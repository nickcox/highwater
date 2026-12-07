//! Reads the session table's costs and call figures off the request path and publishes them
//! in catalogue batches.

use super::{
    analysis::file_identity,
    catalog::CatalogSnapshot,
    session_cache::{self, Cache, Identity, Location, Row},
    LiveState, SessionCatalog, SessionFile,
};
use crate::{
    discovery::FileStamp,
    session_totals::{claude_code_total, codex_total, copilot_total, pi_total, SessionCalls},
    source::SessionLocator,
};
use serde::{Deserialize, Serialize};
use std::{
    collections::{HashMap, HashSet},
    fs,
    sync::{
        atomic::{AtomicUsize, Ordering},
        Arc, Mutex,
    },
    time::{Duration, Instant},
};
use tokio::sync::watch;

const BATCH: Duration = Duration::from_millis(250);
const QUIET: Duration = Duration::from_secs(2);
/// Sessions read at once. Each holds one loaded session in memory while it is read.
const MAX_READERS: usize = 4;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct SessionTotal {
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    includes_children: bool,
    usd: f64,
    kind: TotalKind,
    partial: bool,
    since_ms: Option<i64>,
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    newer_usage: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    through_ms: Option<i64>,
}

/// What the worker found for one stamp. A missing figure means none is available.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
enum TotalKind {
    Estimated,
    Recorded,
    Sum,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub(super) struct SessionTotals {
    pub(super) cost: Option<SessionTotal>,
    pub(super) calls: Option<SessionCalls>,
}

impl SessionTotals {
    pub(super) fn is_cacheable(&self) -> bool {
        self.cost.as_ref().is_none_or(|cost| cost.usd.is_finite())
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub(super) struct TotalKey {
    locator: SessionLocator,
    size: Option<u64>,
    modified: Option<u128>,
    database_revision: Option<u64>,
    started_ms: Option<i64>,
}

impl TotalKey {
    pub(super) fn of(session: &SessionFile) -> Option<Self> {
        if session.byte_size.is_none() && session.source_revision.is_none() {
            return None;
        }
        Some(Self {
            locator: session.source_locator().clone(),
            size: session.byte_size,
            modified: session.modified_nanos,
            database_revision: session.source_revision,
            started_ms: session.started_at.map(|time| time.timestamp_millis()),
        })
    }

    /// Absent when the file no longer matches the catalogue stamp.
    fn read(&self) -> Option<SessionTotals> {
        use SessionLocator::*;
        let path = match &self.locator {
            OpenCode {
                database,
                native_id,
            } => {
                let read = crate::opencode::storage::session_totals(database, native_id).ok();
                return Some(SessionTotals {
                    cost: read
                        .as_ref()
                        .and_then(|(usd, _)| *usd)
                        .map(SessionTotal::sum),
                    calls: read.map(|(_, calls)| calls),
                });
            }
            File(file) => &file.path,
        };
        let matches = || {
            fs::metadata(path).is_ok_and(|metadata| {
                let stamp = FileStamp::of(&metadata);
                Some(stamp.byte_size) == self.size && stamp.modified_nanos == self.modified
            })
        };
        if !matches() {
            return None;
        }
        // The calls the session summary counts, so a full load of every file.
        let loaded = crate::source::load(&self.locator, None).ok();
        let calls = loaded
            .as_ref()
            .map(|loaded| SessionCalls::of(&loaded.normalized.model_calls));
        let cost = match &self.locator {
            OpenCode { .. } => unreachable!(),
            // Pi's cost includes calls on branches the loaded session leaves out.
            File(crate::source::FileLocator {
                reader: crate::source::FileReader::Pi,
                ..
            }) => pi_total(path).ok().flatten().map(SessionTotal::sum),
            File(crate::source::FileLocator {
                reader: crate::source::FileReader::VsCodeCopilot,
                ..
            }) => crate::vscode_copilot::session_total(path)
                .ok()
                .flatten()
                .map(SessionTotal::sum),
            File(crate::source::FileLocator {
                reader: crate::source::FileReader::Codex,
                ..
            }) => loaded
                .as_ref()
                .and_then(|loaded| codex_total(&loaded.normalized))
                .map(|(usd, partial)| SessionTotal {
                    includes_children: false,
                    usd,
                    kind: TotalKind::Estimated,
                    partial,
                    since_ms: None,
                    newer_usage: false,
                    through_ms: None,
                }),
            File(crate::source::FileLocator {
                reader: crate::source::FileReader::ClaudeCode(_),
                ..
            })
            | File(crate::source::FileLocator {
                reader: crate::source::FileReader::Copilot,
                ..
            }) => {
                let cost = if matches!(
                    self.locator,
                    File(crate::source::FileLocator {
                        reader: crate::source::FileReader::ClaudeCode(_),
                        ..
                    })
                ) {
                    claude_code_total(path)
                        .ok()
                        .flatten()
                        .map(|total| (total.cost, total.newer_usage, total.through_ms))
                } else {
                    copilot_total(path)
                        .ok()
                        .flatten()
                        .map(|cost| (cost, false, None))
                };
                cost.map(|(cost, newer_usage, through_ms)| SessionTotal {
                    includes_children: matches!(
                        self.locator,
                        File(crate::source::FileLocator {
                            reader: crate::source::FileReader::ClaudeCode(_),
                            ..
                        })
                    ),
                    usd: cost.total_usd,
                    kind: TotalKind::Recorded,
                    partial: newer_usage
                        || cost
                            .since_ms
                            .zip(self.started_ms)
                            .is_some_and(|(since, start)| since > start),
                    since_ms: cost.since_ms,
                    newer_usage,
                    through_ms,
                })
            }
        };
        matches().then_some(SessionTotals { cost, calls })
    }
}

impl SessionTotal {
    fn sum(usd: f64) -> Self {
        Self {
            includes_children: false,
            usd,
            kind: TotalKind::Sum,
            partial: false,
            since_ms: None,
            newer_usage: false,
            through_ms: None,
        }
    }
}

impl TotalKey {
    fn cache_identity(&self) -> Option<Identity> {
        let SessionLocator::File(file) = &self.locator else {
            return None;
        };
        let identity = file_identity(&file.path, file.reader).ok()?;
        (Some(identity.byte_size) == self.size && Some(identity.modified_nanos) == self.modified)
            .then(|| *identity.digest().as_bytes())
    }
}

struct Job {
    reference: String,
    key: TotalKey,
    identity: Option<Identity>,
}

struct Checked {
    key: TotalKey,
    /// An identity is recorded only for figures that can be persisted.
    identity: Option<Identity>,
}

#[derive(Default)]
struct Worker {
    cache: Option<Cache>,
    sessions: Option<Arc<[SessionFile]>>,
    complete: bool,
    all_checked: bool,
    pruned_references: Option<HashSet<String>>,
    refresh_at: Option<Instant>,
    identities: HashMap<TotalKey, Option<Identity>>,
    // Include missing figures so a log with no checkpoint is read only once per stamp.
    checked: HashMap<SessionLocator, Checked>,
}

type Batch = Vec<(TotalKey, SessionTotals)>;

impl Worker {
    fn cache_operation<T>(
        &mut self,
        operation: impl FnOnce(&mut Cache) -> Result<T, Box<dyn std::error::Error>>,
    ) -> Option<T> {
        match operation(self.cache.as_mut()?) {
            Ok(result) => Some(result),
            Err(_) => {
                session_cache::unavailable("cannot read or update the cache");
                self.cache = None;
                self.refresh_at = None;
                self.identities.clear();
                None
            }
        }
    }

    fn refresh(&mut self, snapshot: &CatalogSnapshot) -> Batch {
        let first = self.sessions.is_none();
        let changed = self
            .sessions
            .as_ref()
            .is_none_or(|sessions| !Arc::ptr_eq(sessions, &snapshot.sessions));
        let completeness_changed = self.complete != snapshot.complete;
        self.complete = snapshot.complete;
        let mut lookups = Vec::new();
        if changed {
            self.all_checked = false;
            self.sessions = Some(snapshot.sessions.clone());
            let locators: HashSet<_> = snapshot.total_keys.iter().map(|key| &key.locator).collect();
            self.checked.retain(|locator, _| locators.contains(locator));
            self.identities
                .retain(|key, _| snapshot.total_keys.contains(key));
            if self.cache.is_some() {
                for session in snapshot.sessions.iter() {
                    if let Some(key) = TotalKey::of(session) {
                        if let std::collections::hash_map::Entry::Vacant(entry) =
                            self.identities.entry(key)
                        {
                            let identity = entry.key().cache_identity();
                            entry.insert(identity);
                            if let Some(identity) = identity {
                                lookups.push((session.id.as_str(), identity));
                            }
                        }
                    }
                }
            }
        }
        let Some(cache) = &self.cache else {
            return Vec::new();
        };
        let elected = if !cache.is_writer()
            && (changed || self.refresh_at.is_none_or(|at| Instant::now() >= at))
        {
            let rows = self.cache_operation(Cache::try_writer).flatten();
            if self.cache.is_some() && rows.is_none() {
                self.refresh_at = Some(Instant::now() + session_cache::RETRY_INTERVAL);
            } else {
                self.refresh_at = None;
            }
            rows
        } else {
            None
        };
        let took_over = elected.is_some();
        if snapshot.complete
            && self.cache.as_ref().is_some_and(Cache::is_writer)
            && (changed || completeness_changed || took_over)
        {
            let references: HashSet<_> = snapshot
                .sessions
                .iter()
                .map(|session| session.id.as_str())
                .collect();
            if self.pruned_references.as_ref().is_none_or(|previous| {
                previous
                    .iter()
                    .any(|reference| !references.contains(reference.as_str()))
            }) {
                self.cache_operation(|cache| cache.prune(&references));
            }
            self.pruned_references = Some(references.into_iter().map(str::to_owned).collect());
        }
        let rows = if let Some(rows) = elected {
            Some(rows)
        } else if first {
            self.cache_operation(|cache| cache.read_all())
        } else if !lookups.is_empty() {
            self.cache_operation(|cache| cache.lookup(&lookups))
        } else {
            None
        };
        let Some(mut rows) = rows else {
            return Vec::new();
        };
        if rows.is_empty() && !took_over {
            return Vec::new();
        }
        let mut hits = Vec::new();
        let mut backfill = Vec::new();
        for session in snapshot.sessions.iter() {
            let Some(key) = TotalKey::of(session) else {
                continue;
            };
            let Some(identity) = self.identities.get(&key).copied().flatten() else {
                continue;
            };
            let checked = self.checked.get(&key.locator).filter(|old| old.key == key);
            let hit = rows
                .remove(&session.id)
                .filter(|(cached, _)| *cached == identity);
            match (hit, checked) {
                (Some((_, figures)), None) => {
                    self.checked.insert(
                        key.locator.clone(),
                        Checked {
                            key: key.clone(),
                            identity: Some(identity),
                        },
                    );
                    hits.push((key, figures));
                }
                (None, Some(old)) if took_over && old.identity == Some(identity) => {
                    if let Some(figures) = snapshot.totals.get(&key) {
                        backfill.push(Row {
                            reference: session.id.clone(),
                            identity,
                            figures: figures.clone(),
                        });
                    }
                }
                _ => {}
            }
        }
        self.cache_operation(|cache| cache.store(&backfill));
        hits
    }

    fn next(
        &mut self,
        snapshot: &CatalogSnapshot,
        stop: &watch::Receiver<bool>,
    ) -> (Batch, bool, Option<Duration>) {
        let hits = self.refresh(snapshot);
        if !hits.is_empty() {
            // Publish every hit before starting any full loads.
            return (hits, true, None);
        }
        let lock_retry = self
            .refresh_at
            .map(|at| at.saturating_duration_since(Instant::now()));
        if self.all_checked {
            return (Vec::new(), false, lock_retry);
        }
        let mut jobs = Vec::new();
        let mut quiet_wait: Option<Duration> = None;
        for session in snapshot.sessions.iter() {
            let Some(key) = TotalKey::of(session) else {
                continue;
            };
            let identity = self.identities.get(&key).copied().flatten();
            if let Some(old) = self.checked.get(&key.locator) {
                if old.key == key {
                    continue;
                }
                if let Some(wait) = session.modified_at.and_then(|modified| {
                    let age = (chrono::Utc::now() - modified).to_std().unwrap_or_default();
                    QUIET.checked_sub(age).filter(|wait| !wait.is_zero())
                }) {
                    quiet_wait = Some(quiet_wait.map_or(wait, |prior| prior.min(wait)));
                    continue;
                }
            }
            jobs.push((
                session.modified_at,
                Job {
                    reference: session.id.clone(),
                    key,
                    identity,
                },
            ));
        }
        if jobs.is_empty() || *stop.borrow() {
            self.all_checked = quiet_wait.is_none();
            return (
                Vec::new(),
                false,
                quiet_wait.into_iter().chain(lock_retry).min(),
            );
        }
        // The table lists the most recently changed sessions first, so they are read first.
        jobs.sort_by_key(|(modified, _)| std::cmp::Reverse(*modified));
        let mut totals = Vec::new();
        let mut rows = Vec::new();
        for (job, read) in read_batch(&jobs, stop) {
            // Publish figures even if an auxiliary input changed during the read.
            // Those figures cannot be stored under the original identity.
            let identity = job.identity.filter(|identity| {
                read.as_ref().is_some_and(SessionTotals::is_cacheable)
                    && job.key.cache_identity() == Some(*identity)
            });
            self.checked.insert(
                job.key.locator.clone(),
                Checked {
                    key: job.key.clone(),
                    identity,
                },
            );
            if let Some(figures) = read {
                if let Some(identity) = identity {
                    if self.cache.as_ref().is_some_and(Cache::is_writer) {
                        rows.push(Row {
                            reference: job.reference.clone(),
                            identity,
                            figures: figures.clone(),
                        });
                    }
                }
                totals.push((job.key.clone(), figures));
            }
        }
        self.cache_operation(|cache| cache.store(&rows));
        (totals, true, None)
    }
}

fn read_batch<'a>(
    jobs: &'a [(Option<chrono::DateTime<chrono::Utc>>, Job)],
    stop: &watch::Receiver<bool>,
) -> Vec<(&'a Job, Option<SessionTotals>)> {
    let started = Instant::now();
    let next = AtomicUsize::new(0);
    let batch = Mutex::new(Vec::new());
    let readers = std::thread::available_parallelism()
        .map_or(1, |cores| cores.get() / 2)
        .clamp(1, MAX_READERS)
        .min(jobs.len());
    std::thread::scope(|scope| {
        for _ in 0..readers {
            scope.spawn(|| loop {
                let published = batch.lock().map_or(true, |batch| !batch.is_empty());
                if *stop.borrow() || (published && started.elapsed() >= BATCH) {
                    break;
                }
                let Some((_, job)) = jobs.get(next.fetch_add(1, Ordering::Relaxed)) else {
                    break;
                };
                let total = job.key.read();
                if let Ok(mut batch) = batch.lock() {
                    batch.push((job, total));
                }
            });
        }
    });
    batch.into_inner().unwrap_or_default()
}

pub(super) async fn run(
    catalog: Arc<SessionCatalog>,
    live: watch::Sender<LiveState>,
    mut shutdown: watch::Receiver<bool>,
    location: Option<Location>,
) {
    let mut worker = Worker::default();
    let mut location = location;
    loop {
        if *shutdown.borrow() {
            break;
        }
        let Ok(snapshot) = catalog.snapshot() else {
            break;
        };
        let open = location.take();
        let stop = shutdown.clone();
        let Ok((next_worker, (totals, more, retry_after))) =
            tokio::task::spawn_blocking(move || {
                if let Some(location) = open {
                    worker.cache = Cache::open(location);
                }
                let batch = worker.next(&snapshot, &stop);
                (worker, batch)
            })
            .await
        else {
            break;
        };
        worker = next_worker;
        if *shutdown.borrow() {
            break;
        }
        if let Ok(Some(revision)) = catalog.install_totals(totals) {
            // Leave availability to the scan worker and never move the revision backwards.
            live.send_if_modified(|state| {
                if state.revision >= revision {
                    return false;
                }
                state.revision = revision;
                true
            });
        }
        if !more {
            tokio::select! {
                _ = shutdown.changed() => break,
                _ = catalog.sessions_changed.notified() => {},
                _ = async {
                    if let Some(wait) = retry_after { tokio::time::sleep(wait).await } else { std::future::pending().await }
                } => {},
            }
        }
    }
}

#[cfg(test)]
mod browser_tests {
    use super::*;
    #[test]
    fn child_inclusion_is_omitted_when_false() {
        let mut total = SessionTotal::sum(1.0);
        assert!(serde_json::to_value(&total)
            .unwrap()
            .get("includesChildren")
            .is_none());
        total.includes_children = true;
        assert_eq!(
            serde_json::to_value(&total).unwrap()["includesChildren"],
            true
        );
    }
}
