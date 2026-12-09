//! Reads the session table's costs and call figures off the request path and publishes them
//! in catalogue batches.

use super::{
    analysis::{file_identity, hash_bytes},
    catalog::CatalogSnapshot,
    opencode_prompts,
    prompt_index::{self, Backend, Index},
    session_cache::{self, Cache, Identity, Location, Row},
    sources::MixedScanner,
    LiveState, SessionCatalog, SessionFile,
};
use crate::{
    discovery::FileStamp,
    domain::prompt::{append_prompt, typed_prompts},
    session_totals::{claude_code_total, codex_total, copilot_total, pi_total, SessionCalls},
    source::SessionLocator,
};
use serde::{Deserialize, Serialize};
use std::{
    collections::{HashMap, HashSet},
    fs,
    path::{Path, PathBuf},
    sync::{
        atomic::{AtomicBool, AtomicUsize, Ordering},
        Arc, Mutex,
    },
    time::{Duration, Instant},
};
use tokio::sync::watch;

const BATCH: Duration = Duration::from_millis(250);
const QUIET: Duration = Duration::from_secs(2);
const SLOW_OPENCODE_READ: Duration = Duration::from_millis(500);
const OPENCODE_REREAD_INTERVAL: Duration = Duration::from_secs(10);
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
    fn read(&self, index_prompts: bool, cached: Option<&SessionTotals>) -> Option<Read> {
        use SessionLocator::*;
        let path = match &self.locator {
            OpenCode {
                database,
                native_id,
            } => {
                let read = crate::opencode::storage::session_totals(database, native_id).ok();
                return Some(Read {
                    prompts: None,
                    figures: SessionTotals {
                        cost: read
                            .as_ref()
                            .and_then(|(usd, _)| *usd)
                            .map(SessionTotal::sum),
                        calls: read.map(|(_, calls)| calls),
                    },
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
        let prompts = index_prompts.then(|| {
            let mut text = String::new();
            if let Some(loaded) = &loaded {
                for prompt in typed_prompts(&loaded.normalized) {
                    append_prompt(&mut text, prompt);
                }
            }
            prompt_index::strip_markers(&mut text);
            text
        });
        if let Some(figures) = cached {
            return matches().then(|| Read {
                figures: figures.clone(),
                prompts,
            });
        }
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
        matches().then_some(Read {
            figures: SessionTotals { cost, calls },
            prompts,
        })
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

    fn prompt_identity(&self) -> Option<Identity> {
        let SessionLocator::File(file) = &self.locator else {
            return None;
        };
        let mut hasher = blake3::Hasher::new();
        hash_bytes(&mut hasher, file.path.as_os_str().as_encoded_bytes());
        hasher.update(&[
            u8::from(self.size.is_some()),
            u8::from(self.modified.is_some()),
        ]);
        hasher.update(&self.size.unwrap_or_default().to_le_bytes());
        hasher.update(&self.modified.unwrap_or_default().to_le_bytes());
        Some(*hasher.finalize().as_bytes())
    }
}

struct Read {
    figures: SessionTotals,
    prompts: Option<String>,
}

struct Job {
    reference: String,
    key: TotalKey,
    identity: Option<Identity>,
    prompt_identity: Option<Identity>,
    cached: Option<SessionTotals>,
}

struct Checked {
    key: TotalKey,
    /// An identity is recorded only for figures that can be persisted.
    identity: Option<Identity>,
}

struct IndexedDatabase {
    instance: u64,
    revision: Option<u64>,
    next_read: Instant,
}

#[derive(Default)]
struct Worker {
    cache: Option<Cache>,
    sessions: Option<Arc<[SessionFile]>>,
    complete: bool,
    all_checked: bool,
    refresh_at: Option<Instant>,
    identities: HashMap<TotalKey, Option<Identity>>,
    index: Option<Index>,
    rebuilding_prompts: bool,
    // Include missing figures so a log with no checkpoint is read only once per stamp.
    checked: HashMap<SessionLocator, Checked>,
    indexed_files: HashMap<String, Identity>,
    indexed_databases: HashMap<PathBuf, IndexedDatabase>,
}

type Batch = Vec<(TotalKey, SessionTotals)>;

impl Worker {
    fn use_memory_index(&mut self) {
        let Some(index) = &self.index else {
            return;
        };
        match Cache::in_memory(index) {
            Ok(cache) => self.cache = Some(cache),
            Err(_) => {
                session_cache::unavailable("cannot create an in-memory prompt index");
                *index.write().expect("prompt index backend") = Backend::Unavailable;
            }
        }
    }

    fn cache_operation<T>(
        &mut self,
        operation: impl FnOnce(&mut Cache) -> Result<T, Box<dyn std::error::Error>>,
    ) -> Option<T> {
        match operation(self.cache.as_mut()?) {
            Ok(result) => Some(result),
            Err(_) => {
                session_cache::unavailable("cannot read or update the cache");
                let was_disk = self.cache.take().is_some_and(|cache| cache.is_disk());
                self.refresh_at = None;
                self.identities.clear();
                self.indexed_files.clear();
                self.indexed_databases.clear();
                if was_disk {
                    self.use_memory_index();
                    self.rebuilding_prompts = self.cache.is_some();
                    self.all_checked = false;
                } else if let Some(index) = &self.index {
                    *index.write().expect("prompt index backend") = Backend::Unavailable;
                }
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
            if self.cache.as_ref().is_some_and(Cache::is_disk) {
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
        if took_over {
            self.all_checked = false;
            self.indexed_files = self
                .cache_operation(|cache| cache.file_prompts())
                .unwrap_or_default();
        }
        if snapshot.complete
            && self.cache.as_ref().is_some_and(Cache::is_writer)
            && (changed || completeness_changed || took_over)
        {
            let references: HashSet<_> = snapshot
                .sessions
                .iter()
                .map(|session| session.id.as_str())
                .collect();
            let prompts = if self.cache.as_ref().is_some_and(Cache::indexes_prompts) {
                prompt_index::current_sessions(&snapshot.sessions)
            } else {
                Default::default()
            };
            self.cache_operation(|cache| cache.prune(&references, &prompts));
            self.indexed_files
                .retain(|reference, _| references.contains(reference.as_str()));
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
                            figures: Some((identity, figures.clone())),
                            prompts: None,
                        });
                    }
                }
                _ => {}
            }
        }
        self.cache_operation(|cache| cache.store(&backfill));
        hits
    }

    fn index_opencode(
        &mut self,
        snapshot: &CatalogSnapshot,
        scanner: &MixedScanner,
        cancelled: Arc<AtomicBool>,
        diagnostics: bool,
    ) -> Option<Duration> {
        if !self.cache.as_ref().is_some_and(Cache::indexes_prompts) {
            return None;
        }
        let mut databases: HashMap<&Path, _> = HashMap::new();
        for session in &*snapshot.sessions {
            let (
                SessionLocator::OpenCode {
                    database,
                    native_id,
                },
                Some(state),
                Some(revision),
            ) = (
                &session.locator,
                session.opencode_prompt,
                session.source_revision,
            )
            else {
                continue;
            };
            let key = (state.instance, revision);
            let (_, sessions) = databases
                .entry(database)
                .or_insert_with(|| (key, HashMap::new()));
            if prompt_index::eligible(session) {
                sessions.insert(native_id.as_str(), session.id.as_str());
            }
        }
        if snapshot.complete {
            self.indexed_databases
                .retain(|path, _| databases.contains_key(path.as_path()));
        }
        let mut retry = None;
        for (database, ((instance, revision), sessions)) in databases {
            if cancelled.load(Ordering::Acquire) {
                break;
            }
            let started = Instant::now();
            if let Some(previous) = self
                .indexed_databases
                .get(database)
                .filter(|previous| previous.instance == instance)
            {
                if previous.revision == Some(revision) {
                    continue;
                }
                if previous.next_read > started {
                    retry = earliest(retry, previous.next_read - started);
                    continue;
                }
            }

            let Some(batch) = opencode_prompts::read_search_batch(
                scanner,
                database,
                instance,
                &sessions,
                Arc::clone(&cancelled),
            ) else {
                retry = earliest(retry, session_cache::RETRY_INTERVAL);
                continue;
            };
            let elapsed = started.elapsed();
            if cancelled.load(Ordering::Acquire) {
                break;
            }
            let stored =
                self.cache_operation(|cache| cache.replace_database(database, &batch.prompts));
            if stored.is_none() {
                break;
            }
            if diagnostics {
                eprintln!(
                    "opencode_prompt_index read_ms={:.3} sessions={} retry={}",
                    elapsed.as_secs_f64() * 1000.0,
                    batch.prompts.len(),
                    batch.retry
                );
            }
            let interval = if elapsed > SLOW_OPENCODE_READ {
                OPENCODE_REREAD_INTERVAL
            } else if batch.retry {
                session_cache::RETRY_INTERVAL
            } else {
                Duration::ZERO
            };
            let next_read = started + interval;
            if batch.retry {
                retry = earliest(retry, next_read.saturating_duration_since(Instant::now()));
            }
            self.indexed_databases.insert(
                database.to_owned(),
                IndexedDatabase {
                    instance,
                    revision: (!batch.retry).then_some(revision),
                    next_read,
                },
            );
        }
        retry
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
            let prompt_identity = if self.cache.as_ref().is_some_and(Cache::indexes_prompts) {
                key.prompt_identity()
                    .filter(|identity| self.indexed_files.get(&session.id) != Some(identity))
            } else {
                None
            };
            let mut cached = None;
            if let Some(old) = self.checked.get(&key.locator) {
                if old.key == key {
                    if prompt_identity.is_none() {
                        continue;
                    }
                    cached = snapshot.totals.get(&key).cloned();
                } else if let Some(wait) = session.modified_at.and_then(|modified| {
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
                    prompt_identity,
                    cached,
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
                read.as_ref()
                    .is_some_and(|read| read.figures.is_cacheable())
                    && job.key.cache_identity() == Some(*identity)
            });
            self.checked.insert(
                job.key.locator.clone(),
                Checked {
                    key: job.key.clone(),
                    identity,
                },
            );
            let (figures, text) = if let Some(Read { figures, prompts }) = read {
                let stored = identity.map(|identity| (identity, figures.clone()));
                totals.push((job.key.clone(), figures));
                (stored, prompts)
            } else {
                (None, None)
            };
            let prompts = job
                .prompt_identity
                .map(|identity| (identity, text.unwrap_or_default()));
            if (figures.is_some() || prompts.is_some())
                && self.cache.as_ref().is_some_and(Cache::is_writer)
            {
                rows.push(Row {
                    reference: job.reference.clone(),
                    figures,
                    prompts,
                });
            }
        }
        if self.cache_operation(|cache| cache.store(&rows)).is_some() {
            for row in rows {
                if let Some((identity, _)) = row.prompts {
                    self.indexed_files.insert(row.reference, identity);
                }
            }
        }
        (totals, true, None)
    }
}

fn earliest(previous: Option<Duration>, next: Duration) -> Option<Duration> {
    Some(previous.map_or(next, |previous| previous.min(next)))
}

fn read_batch<'a>(
    jobs: &'a [(Option<chrono::DateTime<chrono::Utc>>, Job)],
    stop: &watch::Receiver<bool>,
) -> Vec<(&'a Job, Option<Read>)> {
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
                let total = job
                    .key
                    .read(job.prompt_identity.is_some(), job.cached.as_ref());
                if let Ok(mut batch) = batch.lock() {
                    batch.push((job, total));
                }
            });
        }
    });
    batch.into_inner().unwrap_or_default()
}

#[derive(Default)]
pub(super) struct Storage {
    pub location: Option<Location>,
    pub index: Option<Index>,
    pub perf_diagnostics: bool,
    pub scanner: Option<Arc<MixedScanner>>,
}

pub(super) async fn run(
    catalog: Arc<SessionCatalog>,
    live: watch::Sender<LiveState>,
    mut shutdown: watch::Receiver<bool>,
    storage: Storage,
) {
    let Storage {
        location,
        index,
        perf_diagnostics,
        scanner,
    } = storage;
    let mut worker = Worker {
        index,
        ..Worker::default()
    };
    let mut open = Some(location);
    let cancelled = Arc::new(AtomicBool::new(false));
    loop {
        if *shutdown.borrow() {
            break;
        }
        let Ok(snapshot) = catalog.snapshot() else {
            break;
        };
        let open = open.take();
        let stop = shutdown.clone();
        let scanner = scanner.clone();
        let signal = Arc::clone(&cancelled);
        let mut task = tokio::task::spawn_blocking(move || {
            if let Some(location) = open {
                worker.cache =
                    location.and_then(|location| Cache::open(location, worker.index.as_ref()));
                if worker.cache.is_none() {
                    worker.use_memory_index();
                }
            }
            let (totals, more, mut retry) = worker.next(&snapshot, &stop);
            // Publish warm figure hits before starting an OpenCode read.
            if totals.is_empty() && !*stop.borrow() {
                if let Some(scanner) = scanner {
                    let prompt_retry =
                        worker.index_opencode(&snapshot, &scanner, signal, perf_diagnostics);
                    retry = retry.into_iter().chain(prompt_retry).min();
                }
            }
            let more = more || std::mem::take(&mut worker.rebuilding_prompts);
            (worker, (totals, more, retry))
        });
        let result = tokio::select! {
            result = &mut task => result,
            _ = shutdown.changed() => {
                cancelled.store(true, Ordering::Release);
                let _ = task.await;
                break;
            }
        };
        let Ok((next_worker, (totals, more, retry_after))) = result else {
            break;
        };
        worker = next_worker;
        if *shutdown.borrow() {
            break;
        }
        if let Ok(Some(revision)) = catalog.install_totals(totals) {
            super::publish_revision(&live, revision);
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
