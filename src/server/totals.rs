use super::{
    analysis::{file_identity, hash_bytes},
    catalog::CatalogSnapshot,
    opencode_prompts,
    prompt_index::{self, Backend, Index},
    session_cache::{self, Cache, Identity, Location, Row},
    sources::MixedScanner,
    watcher::{WatchHint, WatchSignals},
    LiveState, SessionCatalog, SessionFile,
};
use crate::{
    api::CostTotals,
    discovery::FileStamp,
    domain::prompt::{append_prompt, typed_prompt_times, typed_prompts},
    domain::{Harness, NormalizedModelCall, NormalizedSession},
    session_totals::SessionCalls,
    source::{FileLocator, FileReader, SessionLocator},
    statistics::{calculate_with_cost, Daily},
};
use serde::{Deserialize, Serialize};
use std::{
    collections::{HashMap, HashSet},
    fs::{self, File},
    io::Read as _,
    path::{Path, PathBuf},
    sync::{
        atomic::{AtomicBool, AtomicUsize, Ordering},
        Arc, Mutex,
    },
    time::{Duration, Instant},
};
use tokio::sync::{mpsc, watch};

mod calendar;
pub(super) mod daily;

const BATCH: Duration = Duration::from_millis(250);
const QUIET: Duration = Duration::from_secs(2);
const SLOW_OPENCODE_READ: Duration = Duration::from_millis(500);
const OPENCODE_REREAD_INTERVAL: Duration = Duration::from_secs(10);
const MAX_READERS: usize = 4;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub(super) enum SessionTotal {
    Estimate { summary: CostTotals },
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub(super) struct SessionTotals {
    pub(super) cost: Option<SessionTotal>,
    pub(super) calls: Option<SessionCalls>,
    pub(super) last_activity_ms: Option<i64>,
}

#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub(super) struct TotalKey {
    locator: SessionLocator,
    size: Option<u64>,
    modified: Option<u128>,
    database_revision: Option<u64>,
    database_instance: Option<u64>,
    started_ms: Option<i64>,
}

impl TotalKey {
    pub(super) fn of(session: &SessionFile) -> Option<Self> {
        if session.byte_size.is_none() && session.opencode.is_none() {
            return None;
        }
        Some(Self {
            locator: session.source_locator().clone(),
            size: session.byte_size,
            modified: session.modified_nanos,
            database_revision: session.opencode.map(|state| state.revision),
            database_instance: session.opencode.map(|state| state.instance),
            started_ms: session.started_at.map(|time| time.timestamp_millis()),
        })
    }

    pub(super) fn locator(&self) -> &SessionLocator {
        &self.locator
    }

    pub(super) fn supersedes(&self, prior: &Self) -> bool {
        self.locator == prior.locator
            && self.started_ms == prior.started_ms
            && match (self.size, prior.size) {
                (Some(size), Some(old)) => size > old,
                (None, None) => {
                    self.database_instance == prior.database_instance
                        && self
                            .database_revision
                            .zip(prior.database_revision)
                            .is_some_and(|(revision, old)| revision > old)
                }
                _ => false,
            }
    }

    fn read(
        &self,
        index_prompts: bool,
        cached: Option<&SessionTotals>,
        after_read: impl FnOnce(),
    ) -> ReadResult {
        self.read_for(
            Purpose::Figures {
                index_prompts,
                cached,
            },
            after_read,
        )
    }

    fn read_for(&self, purpose: Purpose<'_>, after_read: impl FnOnce()) -> ReadResult {
        let file = match &self.locator {
            SessionLocator::OpenCode {
                database,
                native_id,
            } => {
                if let Purpose::Statistics(session, _) = purpose {
                    let loaded = crate::opencode::storage::load_figures_with_prompt_times(
                        database, native_id,
                    )
                    .ok();
                    let Some(loaded) = loaded else {
                        return ReadResult::Current(statistics_read(
                            session,
                            None,
                            None::<Vec<Option<i64>>>,
                        ));
                    };
                    let mut read = statistics_read(
                        session,
                        Some((&loaded.calls, loaded.activity)),
                        loaded.prompts.ok(),
                    );
                    if loaded.recovered_user_time {
                        read.figures = call_figures(None);
                    }
                    return ReadResult::Current(read);
                }
                let loaded = crate::opencode::storage::load_figures(database, native_id).ok();
                return ReadResult::Current(Read {
                    prompts: None,
                    daily: None,
                    unreadable_traces: false,
                    figures: call_figures(
                        loaded
                            .as_ref()
                            .map(|(calls, at)| (calls.as_slice(), Harness::OpenCode, *at)),
                    ),
                });
            }
            SessionLocator::File(file) => file,
        };
        let matches = || {
            fs::metadata(&file.path).is_ok_and(|metadata| {
                let stamp = FileStamp::of(&metadata);
                Some(stamp.byte_size) == self.size && stamp.modified_nanos == self.modified
            })
        };
        let identity = match purpose {
            Purpose::Statistics(..) => match self.file_revision() {
                FileRevision::Current(identity) => Some(identity),
                FileRevision::Changed => return ReadResult::Changed(None),
                FileRevision::Unavailable => return ReadResult::Unavailable,
            },
            Purpose::Figures { .. } if !matches() => {
                return ReadResult::Changed(self.read_snapshot(file))
            }
            Purpose::Figures { .. } => None,
        };
        let (loaded, unreadable_traces) = match purpose {
            Purpose::Statistics(..) => crate::source::load_file_for_statistics(file)
                .map_or((None, false), |(s, unreadable)| (Some(s), unreadable)),
            Purpose::Figures { .. } => (crate::source::load_file_for_figures(file).ok(), false),
        };
        let read = match purpose {
            Purpose::Statistics(session, index_prompts) => {
                let mut read = statistics_read(
                    session,
                    loaded
                        .as_ref()
                        .map(|s| (s.model_calls.as_slice(), s.last_activity_ms)),
                    loaded.as_ref().map(typed_prompt_times),
                );
                read.unreadable_traces = unreadable_traces;
                read.prompts = index_prompts.then(|| file_prompt_text(loaded.as_ref()));
                read
            }
            Purpose::Figures {
                index_prompts,
                cached,
            } => Read {
                figures: cached
                    .cloned()
                    .unwrap_or_else(|| file_figures(loaded.as_ref())),
                prompts: index_prompts.then(|| file_prompt_text(loaded.as_ref())),
                daily: None,
                unreadable_traces: false,
            },
        };
        drop(loaded);
        after_read();
        match identity {
            Some(before) => match self.file_revision() {
                FileRevision::Unavailable => ReadResult::Unavailable,
                FileRevision::Current(after) if before == after => ReadResult::Current(read),
                _ => ReadResult::Changed(None),
            },
            None if !matches() => {
                drop(read);
                ReadResult::Changed(self.read_snapshot(file))
            }
            _ => ReadResult::Current(read),
        }
    }

    // Only publish a fallback from a single, stable copy of the complete JSONL records.
    fn read_snapshot(&self, file: &FileLocator) -> Option<SessionTotals> {
        if file.reader == FileReader::Codex && crate::codex::is_compressed(&file.path) {
            // Compressed Codex files are finished sessions, not appendable JSONL.
            return None;
        }
        let metadata = fs::symlink_metadata(&file.path).ok()?;
        if !metadata.is_file() || metadata.len() < self.size? {
            return None;
        }
        let mut input = File::open(&file.path).ok()?;
        let stamp = FileStamp::of(&metadata);
        let mut bytes = Vec::new();
        (&mut input)
            .take(stamp.byte_size)
            .read_to_end(&mut bytes)
            .ok()?;
        if bytes.len() as u64 != stamp.byte_size
            || FileStamp::of(&input.metadata().ok()?) != stamp
            || FileStamp::of(&fs::symlink_metadata(&file.path).ok()?) != stamp
        {
            return None;
        }
        let end = bytes.iter().rposition(|byte| *byte == b'\n')?;
        let loaded = crate::source::load_file_from(file, &mut &bytes[..=end], false).ok()?;
        Some(file_figures(Some(&loaded.normalized)))
    }
}

fn file_prompt_text(loaded: Option<&NormalizedSession>) -> String {
    let mut text = String::new();
    if let Some(loaded) = loaded {
        for prompt in typed_prompts(loaded) {
            append_prompt(&mut text, prompt);
        }
    }
    prompt_index::strip_markers(&mut text);
    text
}

fn file_figures(loaded: Option<&NormalizedSession>) -> SessionTotals {
    call_figures(loaded.map(|session| {
        (
            session.model_calls.as_slice(),
            session.source.kind,
            session.last_activity_ms,
        )
    }))
}

fn call_figures(loaded: Option<(&[NormalizedModelCall], Harness, Option<i64>)>) -> SessionTotals {
    SessionTotals {
        cost: loaded.map(|(calls, harness, _)| SessionTotal::Estimate {
            summary: crate::pricing::summarize(
                calls
                    .iter()
                    .map(|call| crate::analysis::assess_cost(call, harness)),
            ),
        }),
        calls: loaded.map(|(calls, _, _)| SessionCalls::of(calls)),
        last_activity_ms: loaded.and_then(|(_, _, at)| at),
    }
}

enum FileRevision {
    Current(Identity),
    Changed,
    Unavailable,
}

impl TotalKey {
    fn file_revision(&self) -> FileRevision {
        let (SessionLocator::File(file), Some(size), Some(modified)) =
            (&self.locator, self.size, self.modified)
        else {
            return FileRevision::Unavailable;
        };
        let Ok(identity) = file_identity(&file.path, file.reader) else {
            return FileRevision::Unavailable;
        };
        if identity.byte_size != size || identity.modified_nanos != modified {
            return FileRevision::Changed;
        }
        FileRevision::Current(*identity.digest().as_bytes())
    }

    fn cache_identity(&self) -> Option<Identity> {
        match self.file_revision() {
            FileRevision::Current(identity) => Some(identity),
            _ => None,
        }
    }

    pub(super) fn prompt_identity(&self) -> Option<Identity> {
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

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(super) enum StatisticsError {
    Conflict,
    Unavailable,
    Changed,
}

/// Report a conflict once per ambiguous reference and count each locator once.
pub(super) fn selections(snapshot: &CatalogSnapshot) -> impl Iterator<Item = (usize, bool)> + '_ {
    let sessions = if snapshot.figures_enabled {
        snapshot.sessions.as_ref()
    } else {
        &[]
    };
    distinct_sessions(sessions.iter().enumerate())
}

pub(super) fn distinct_sessions<'a>(
    sessions: impl Iterator<Item = (usize, &'a SessionFile)> + Clone + 'a,
) -> impl Iterator<Item = (usize, bool)> + 'a {
    let mut references = HashMap::new();
    for (_, session) in sessions.clone() {
        let locator = session.source_locator();
        let first = references.entry(&session.id).or_insert(Some(locator));
        if *first != Some(locator) {
            *first = None;
        }
    }
    let mut seen = HashSet::new();
    sessions.filter_map(move |(index, session)| {
        let locator = session.source_locator();
        let unique = references.remove(&session.id)?;
        if unique.is_none() {
            return Some((index, true));
        }
        if !seen.insert(locator) {
            return None;
        }
        Some((index, false))
    })
}

fn check_database(
    scanner: Option<&MixedScanner>,
    session: &SessionFile,
) -> Result<(), StatisticsError> {
    if let Some((path, _, listing)) = session.opencode_listing() {
        let current = scanner
            .and_then(|s| s.database_revision(path))
            .ok_or(StatisticsError::Unavailable)?;
        if current != (listing.instance, listing.revision) {
            // Another instance is a replaced database, whose earlier figures must go.
            return Err(if current.0 == listing.instance {
                StatisticsError::Changed
            } else {
                StatisticsError::Unavailable
            });
        }
    }
    Ok(())
}

fn session_statistics(
    snapshot: &CatalogSnapshot,
    scanner: Option<&MixedScanner>,
    session: &SessionFile,
    index_prompts: bool,
) -> Result<Read, StatisticsError> {
    let key = snapshot
        .total_key(session.source_locator())
        .ok_or(StatisticsError::Unavailable)?;
    check_database(scanner, session)?;
    let read = key.read_for(Purpose::Statistics(session, index_prompts), || {});
    check_database(scanner, session)?;
    match read {
        ReadResult::Current(read) => Ok(read),
        ReadResult::Changed(_) => Err(StatisticsError::Changed),
        _ => Err(StatisticsError::Unavailable),
    }
}

enum Purpose<'a> {
    Figures {
        index_prompts: bool,
        cached: Option<&'a SessionTotals>,
    },
    Statistics(&'a SessionFile, bool),
}

fn statistics_read(
    session: &SessionFile,
    loaded: Option<(&[NormalizedModelCall], Option<i64>)>,
    prompts: Option<impl IntoIterator<Item = Option<i64>>>,
) -> Read {
    let calls = loaded.map(|(calls, _)| calls);
    let (daily, cost) = calculate_with_cost(
        session.harness,
        session.parent_reference.is_some(),
        calls,
        prompts,
    );
    Read {
        figures: SessionTotals {
            cost: cost.map(|summary| SessionTotal::Estimate { summary }),
            calls: calls.map(SessionCalls::of),
            last_activity_ms: loaded.and_then(|(_, at)| at),
        },
        prompts: None,
        daily: Some(daily),
        unreadable_traces: false,
    }
}

struct Read {
    figures: SessionTotals,
    daily: Option<Daily>,
    unreadable_traces: bool,
    prompts: Option<String>,
}

enum ReadResult {
    Current(Read),
    Unavailable,
    Changed(Option<SessionTotals>),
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

type FigureReads = HashMap<SessionLocator, FigureRead>;

struct FigureRead {
    modified: Option<chrono::DateTime<chrono::Utc>>,
    started: Instant,
    slow: bool,
}

impl FigureRead {
    fn new(session: &SessionFile, started: Instant) -> Self {
        Self {
            modified: session.modified_at,
            started,
            slow: started.elapsed() > SLOW_OPENCODE_READ,
        }
    }

    fn due(&self, session: &SessionFile, snapshot: &CatalogSnapshot, key: &TotalKey) -> Instant {
        // A failed attempt takes a turn but must not delay the first usable figures.
        if (!self.slow && self.modified != session.modified_at)
            || snapshot
                .figures(key)
                .is_none_or(|figures| figures.calls.is_none())
        {
            self.started
        } else {
            self.started + OPENCODE_REREAD_INTERVAL
        }
    }
}

struct IndexedDatabase {
    instance: u64,
    revision: Option<u64>,
    next_read: Instant,
}

fn quiet_wait(session: &SessionFile) -> Option<Duration> {
    if session.opencode.is_some() {
        return None;
    }
    let age = (chrono::Utc::now() - session.modified_at?)
        .to_std()
        .unwrap_or_default();
    QUIET.checked_sub(age).filter(|wait| !wait.is_zero())
}

#[derive(Default)]
struct Worker {
    daily: daily::Refresh,
    figure_reads: FigureReads,
    #[cfg(test)]
    one_job: bool,
    ordinary_turn: bool,
    cache: Option<Cache>,
    sessions: Option<Arc<[SessionFile]>>,
    pruned: bool,
    all_checked: bool,
    refresh_at: Option<Instant>,
    identities: HashMap<TotalKey, Option<Identity>>,
    index: Option<Index>,
    rebuilding_prompts: bool,
    index_changed: bool,
    shared_index_stamp: Option<[Option<FileStamp>; 2]>,
    // Include missing figures so a log with no checkpoint is read only once per stamp.
    checked: HashMap<SessionLocator, Checked>,
    // Indices into self.sessions with an unambiguous file reference.
    prompt_files: HashSet<usize>,
    indexed_files: HashMap<String, Identity>,
    indexed_databases: HashMap<PathBuf, IndexedDatabase>,
}

// The flag is true only for results for the exact catalogue stamp.
pub(super) type Batch = Vec<(TotalKey, SessionTotals, bool)>;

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
                self.index_changed |= self.index.is_some();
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
        let mut lookups = Vec::new();
        if changed {
            self.all_checked = false;
            self.sessions = Some(snapshot.sessions.clone());
            if self.index.is_some() || self.cache.as_ref().is_some_and(Cache::indexes_prompts) {
                self.prompt_files = prompt_index::file_indices(&snapshot.sessions).collect();
            }
            self.figure_reads
                .retain(|locator, _| snapshot.total_key(locator).is_some());
            self.checked
                .retain(|locator, _| snapshot.total_key(locator).is_some());
            self.identities
                .retain(|key, _| snapshot.total_key(key.locator()) == Some(key));
            if self.cache.as_ref().is_some_and(Cache::is_disk) {
                for session in snapshot.sessions.iter() {
                    if let Some(key) = snapshot.total_key(session.source_locator()) {
                        if let std::collections::hash_map::Entry::Vacant(entry) =
                            self.identities.entry(key.clone())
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
            let stamp = self.cache.as_ref().and_then(Cache::shared_index_stamp);
            self.index_changed |= stamp.is_some() && stamp != self.shared_index_stamp;
            self.shared_index_stamp = stamp;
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
            self.index_changed |= self.index.is_some();
            self.all_checked = false;
            self.indexed_files = self
                .cache_operation(|cache| cache.file_prompts())
                .unwrap_or_default();
        }
        if !self.pruned && snapshot.complete && self.cache.as_ref().is_some_and(Cache::is_writer) {
            self.pruned = true;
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
            // A conflict can prune a prompt row even when both catalogue entries remain.
            self.indexed_files.retain(|reference, _| {
                prompts
                    .get("")
                    .is_some_and(|files| files.contains_key(reference.as_str()))
            });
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
            let Some(key) = snapshot.total_key(session.source_locator()) else {
                continue;
            };
            let Some(identity) = self.identities.get(key).copied().flatten() else {
                continue;
            };
            let checked = self.checked.get(&key.locator).filter(|old| &old.key == key);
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
                    hits.push((key.clone(), figures, true));
                }
                (None, Some(old)) if took_over && old.identity == Some(identity) => {
                    if let Some(figures) = snapshot.exact_figures(key) {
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
            let Some((database, native_id, state)) = session.opencode_listing() else {
                continue;
            };
            let key = (state.instance, state.revision);
            let (_, sessions) = databases
                .entry(database)
                .or_insert_with(|| (key, HashMap::new()));
            if prompt_index::eligible(session) {
                sessions.insert(native_id, session.id.as_str());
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
            let stored = self.cache_operation(|cache| {
                cache.replace_database(database, &batch.prompts, batch.retry)
            });
            if stored.is_none() {
                break;
            }
            self.index_changed = true;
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
        scanner: Option<&MixedScanner>,
        mut request_scan: impl FnMut(),
    ) -> (Batch, bool, Option<Duration>) {
        let hits = self.refresh(snapshot);
        if !hits.is_empty() {
            // Publish every hit before starting any full loads.
            return (hits, true, None);
        }
        let ordinary = std::mem::take(&mut self.ordinary_turn)
            && !self.all_checked
            && self.daily.has_work(snapshot);
        if !ordinary && snapshot.statistics_scan.is_some() && !*stop.borrow() {
            let now = tokio::time::Instant::now();
            let batch = std::thread::scope(|scope| {
                scope
                    .spawn(|| self.daily_batch(snapshot, scanner, stop, now, calendar::local()))
                    .join()
                    .expect("statistics worker")
            });
            if let Some(batch) = batch {
                self.ordinary_turn = true;
                return (batch, true, None);
            }
        }
        let lock_retry = self
            .refresh_at
            .map(|at| at.saturating_duration_since(Instant::now()))
            .into_iter()
            .chain(self.daily.wait())
            .min();
        if self.all_checked {
            return (Vec::new(), false, lock_retry);
        }
        // The daily queue also supplies figures for new revisions. Only
        // independent jobs, such as missing prompt entries, need a turn here.
        let shared = ordinary.then(|| self.daily.shared_reads(snapshot));
        let mut jobs = Vec::new();
        let mut quiet = None;
        for (index, session) in snapshot.sessions.iter().enumerate() {
            let Some(key) = snapshot.total_key(session.source_locator()) else {
                continue;
            };
            if shared.as_ref().is_some_and(|rows| rows.contains(&index))
                && snapshot.exact_figures(key).is_none()
            {
                continue;
            }
            let identity = self.identities.get(key).copied().flatten();
            let prompt_identity = if self.prompt_files.contains(&index)
                && self.cache.as_ref().is_some_and(Cache::indexes_prompts)
            {
                key.prompt_identity()
                    .filter(|identity| self.indexed_files.get(&session.id) != Some(identity))
            } else {
                None
            };
            let mut cached = None;
            if let Some(old) = self.checked.get(&key.locator) {
                if &old.key == key {
                    // Only an exact result can be reused to fill in a missing prompt entry.
                    let Some(figures) = snapshot
                        .exact_figures(key)
                        .filter(|_| prompt_identity.is_some())
                    else {
                        continue;
                    };
                    cached = Some(figures.clone());
                } else if let Some(wait) = quiet_wait(session) {
                    quiet = earliest(quiet, wait);
                    continue;
                }
            }
            if let Some(wait) = self.figure_reads.get(key.locator()).and_then(|read| {
                read.due(session, snapshot, key)
                    .checked_duration_since(Instant::now())
            }) {
                quiet = earliest(quiet, wait);
                continue;
            }
            jobs.push((
                session,
                Job {
                    reference: session.id.clone(),
                    key: key.clone(),
                    identity,
                    prompt_identity,
                    cached,
                },
            ));
        }
        if jobs.is_empty() || *stop.borrow() {
            if ordinary && quiet.is_none() {
                self.daily.independent_jobs_done = true;
            }
            self.all_checked = !ordinary && quiet.is_none();
            return (
                Vec::new(),
                ordinary,
                quiet.into_iter().chain(lock_retry).min(),
            );
        }
        jobs.sort_by_cached_key(|(session, job)| {
            let prior = self
                .figure_reads
                .get(job.key.locator())
                .map(|read| read.due(session, snapshot, &job.key));
            (prior, std::cmp::Reverse(session.modified_at))
        });
        // Start one re-read alongside the first unread session so a long
        // initial scan does not hold up the session being written.
        let unread =
            jobs.partition_point(|(_, job)| !self.figure_reads.contains_key(job.key.locator()));
        if unread > 1 && unread < jobs.len() {
            jobs[1..=unread].rotate_right(1);
        }
        #[cfg(test)]
        if self.one_job {
            jobs.truncate(1);
        }
        let batch = read_batch(&jobs, stop, &mut self.figure_reads);
        let (totals, raced) = self.finish_batch(batch);
        if raced {
            request_scan();
        }
        (totals, true, None)
    }

    fn finish_batch<'a>(
        &mut self,
        reads: impl IntoIterator<Item = (&'a Job, ReadResult)>,
    ) -> (Batch, bool) {
        let mut totals = Vec::new();
        let mut rows = Vec::new();
        let mut raced = false;
        for (job, read) in reads {
            let ReadResult::Current(Read {
                figures, prompts, ..
            }) = read
            else {
                if let ReadResult::Changed(Some(figures)) = read {
                    totals.push((job.key.clone(), figures, false));
                }
                self.checked.insert(
                    job.key.locator.clone(),
                    Checked {
                        key: job.key.clone(),
                        identity: None,
                    },
                );
                raced = true;
                continue;
            };
            // Publish figures even if an auxiliary input changed during the read.
            // Those figures cannot be stored under the original identity.
            let identity = job
                .identity
                .filter(|identity| job.key.cache_identity() == Some(*identity));
            self.checked.insert(
                job.key.locator.clone(),
                Checked {
                    key: job.key.clone(),
                    identity,
                },
            );
            let stored = identity.map(|identity| (identity, figures.clone()));
            totals.push((job.key.clone(), figures, true));
            let prompts = job
                .prompt_identity
                .map(|identity| (identity, prompts.unwrap_or_default()));
            if (stored.is_some() || prompts.is_some())
                && self.cache.as_ref().is_some_and(Cache::is_writer)
            {
                rows.push(Row {
                    reference: job.reference.clone(),
                    figures: stored,
                    prompts,
                });
            }
        }
        if self.cache_operation(|cache| cache.store(&rows)).is_some() {
            for row in rows {
                if let Some((identity, _)) = row.prompts {
                    self.index_changed = true;
                    self.indexed_files.insert(row.reference, identity);
                }
            }
        }
        (totals, raced)
    }
}

fn earliest(previous: Option<Duration>, next: Duration) -> Option<Duration> {
    Some(previous.map_or(next, |previous| previous.min(next)))
}

fn read_batch<'a>(
    jobs: &'a [(&SessionFile, Job)],
    stop: &watch::Receiver<bool>,
    reads: &mut FigureReads,
) -> Vec<(&'a Job, ReadResult)> {
    let started = Instant::now();
    let next = AtomicUsize::new(0);
    let batch = Mutex::new((Vec::new(), reads));
    let readers = std::thread::available_parallelism()
        .map_or(1, |cores| cores.get() / 2)
        .clamp(1, MAX_READERS)
        .min(jobs.len());
    std::thread::scope(|scope| {
        for _ in 0..readers {
            scope.spawn(|| loop {
                let published = batch.lock().map_or(true, |batch| !batch.0.is_empty());
                if *stop.borrow() || (published && started.elapsed() >= BATCH) {
                    break;
                }
                let Some((session, job)) = jobs.get(next.fetch_add(1, Ordering::Relaxed)) else {
                    break;
                };
                let reading = Instant::now();
                let total = job
                    .key
                    .read(job.prompt_identity.is_some(), job.cached.as_ref(), || {});
                let read = FigureRead::new(session, reading);
                if let Ok(mut batch) = batch.lock() {
                    if session.opencode.is_some() {
                        batch.1.insert(job.key.locator.clone(), read);
                    }
                    batch.0.push((job, total));
                }
            });
        }
    });
    batch.into_inner().map(|(rows, _)| rows).unwrap_or_default()
}

#[derive(Default)]
pub(super) struct Storage {
    pub location: Option<Location>,
    pub index: Option<Index>,
    pub perf_diagnostics: bool,
    pub scanner: Option<Arc<MixedScanner>>,
    pub refresh: Option<(mpsc::Sender<WatchHint>, Arc<WatchSignals>)>,
}

pub(super) async fn run(
    catalog: Arc<SessionCatalog>,
    live: watch::Sender<LiveState>,
    mut shutdown: watch::Receiver<bool>,
    storage: Storage,
) {
    if !catalog.snapshot().is_ok_and(|s| s.figures_enabled) {
        return;
    }
    let Storage {
        location,
        index,
        perf_diagnostics,
        scanner,
        refresh,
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
        let refresh = refresh.clone();
        let signal = Arc::clone(&cancelled);
        let mut task = tokio::task::spawn_blocking(move || {
            if let Some(location) = open {
                worker.index_changed = worker.index.is_some();
                worker.cache =
                    location.and_then(|location| Cache::open(location, worker.index.as_ref()));
                if worker.cache.is_none() {
                    worker.use_memory_index();
                }
            }
            let (totals, more, mut retry) =
                worker.next(&snapshot, &stop, scanner.as_deref(), || {
                    if let Some((sender, signals)) = &refresh {
                        if sender.try_send(WatchHint::Filesystem).is_err() {
                            signals.overflow.store(true, Ordering::Release);
                            signals.wake.notify_one();
                        }
                    }
                });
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
        if let Some((scan, result)) = worker.daily.publication.take() {
            catalog.publish_statistics(scan, result);
        }
        let index_changed = std::mem::take(&mut worker.index_changed);
        if let Ok(Some(revision)) = catalog.install_worker_batch(totals, index_changed) {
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
mod statistics_tests;
#[cfg(test)]
pub(super) use statistics_tests::statistics;

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    const PI_LOG: &str = include_str!("../../fixtures/pi/copilot-economics.jsonl");

    #[test]
    fn cache_prunes_only_on_the_first_complete_scan_as_writer() {
        use super::super::{
            sources::SourceSet,
            tests::{opencode_session, search_json},
        };

        let directory = tempfile::tempdir().unwrap();
        let sources = SourceSet {
            searched: Vec::new(),
            pi_roots: vec![],
            databases: vec![],
            claude_roots: vec![],
            vscode_user_dirs: vec![],
            codex_homes: vec![],
            copilot_homes: vec![],
        };
        let index = Index::default();
        let open = || {
            let location =
                Location::new(&sources, Some(directory.path().join("cache.db"))).unwrap();
            Cache::open(location, Some(&index)).unwrap()
        };
        let mut cache = open();
        assert!(cache.try_writer().unwrap().is_some());
        let mut session = opencode_session("session");
        let added = opencode_session("added");
        let orphan = opencode_session("orphan");
        cache
            .replace_database(
                Path::new("synthetic.db"),
                &[
                    (session.id.clone(), "synthetic prompt".into()),
                    (orphan.id.clone(), "stale prompt".into()),
                ],
                false,
            )
            .unwrap();
        let mut writer = Worker {
            cache: Some(cache),
            ..Worker::default()
        };
        let mut reader = Worker {
            cache: Some(open()),
            ..Worker::default()
        };
        let catalog = SessionCatalog::new("test".into(), vec![session.clone()], false);
        let indexed = || {
            search_json(
                &index,
                &[opencode_session("session"), orphan.clone()],
                "prompt",
            )["indexed"]
                .as_u64()
                .unwrap()
        };
        writer.refresh(&catalog.snapshot().unwrap());
        assert_eq!(indexed(), 2);
        catalog.install(vec![session.clone()], true).unwrap();
        writer.refresh(&catalog.snapshot().unwrap());
        assert_eq!(indexed(), 1);

        session.opencode.as_mut().unwrap().revision = 2;
        for sessions in [
            vec![session.clone()],
            vec![session, added.clone()],
            vec![added.clone()],
        ] {
            catalog.install(sessions, true).unwrap();
            writer.refresh(&catalog.snapshot().unwrap());
            assert_eq!(indexed(), 1);
        }
        reader.refresh(&catalog.snapshot().unwrap());
        assert!(!reader.cache.as_ref().unwrap().is_writer());
        drop(writer);

        catalog.install(vec![added.clone()], false).unwrap();
        reader.refresh_at = None;
        reader.refresh(&catalog.snapshot().unwrap());
        assert!(reader.cache.as_ref().unwrap().is_writer());
        assert_eq!(indexed(), 1);
        catalog.install(vec![added], true).unwrap();
        reader.refresh(&catalog.snapshot().unwrap());
        assert_eq!(indexed(), 0);
    }

    #[test]
    fn a_raced_read_publishes_only_complete_records_and_is_not_cached() {
        let temporary = tempfile::tempdir().unwrap();
        let source = temporary.path().join("source");
        fs::create_dir(&source).unwrap();
        let root = fs::canonicalize(source).unwrap();
        let path = root.join("session.jsonl");
        fs::write(&path, PI_LOG).unwrap();
        let discover = || super::super::catalog::discover(&root, None).unwrap();
        let sessions = discover();
        let key = TotalKey::of(&sessions[0]).unwrap();
        let job = Job {
            reference: sessions[0].id.clone(),
            identity: Some(key.cache_identity().unwrap()),
            prompt_identity: key.prompt_identity(),
            key: key.clone(),
            cached: None,
        };
        let catalog = SessionCatalog::new("test".into(), sessions, true);
        let sources = super::super::sources::SourceSet {
            searched: Vec::new(),
            pi_roots: vec![root.clone()],
            databases: vec![],
            claude_roots: vec![],
            vscode_user_dirs: vec![],
            codex_homes: vec![],
            copilot_homes: vec![],
        };
        let location = Location::new(&sources, Some(temporary.path().join("figures.db"))).unwrap();
        let mut cache = Cache::open(location, None).unwrap();
        assert!(cache.try_writer().unwrap().is_some());
        let mut worker = Worker {
            cache: Some(cache),
            ..Worker::default()
        };

        let mut record: serde_json::Value =
            serde_json::from_str(PI_LOG.lines().last().unwrap()).unwrap();
        record["parentId"] = record["id"].clone();
        record["id"] = "active-call".into();
        let mut output = fs::OpenOptions::new().append(true).open(&path).unwrap();
        let read = key.read(true, None, || write!(output, "{record}").unwrap());
        let growing = discover();
        let growing_key = TotalKey::of(&growing[0]).unwrap();
        catalog.install(growing, true).unwrap();
        let (batch, raced) = worker.finish_batch([(&job, read)]);
        assert!(raced);
        assert!(catalog
            .install_worker_batch(batch, false)
            .unwrap()
            .is_some());
        let snapshot = catalog.snapshot().unwrap();
        assert!(!snapshot.has_exact_figures());
        let previous = snapshot.figures(&growing_key).unwrap().clone();
        assert_eq!(previous.calls.as_ref().unwrap().count, 7);
        assert!(worker
            .cache
            .as_ref()
            .unwrap()
            .read_all()
            .unwrap()
            .is_empty());

        writeln!(output).unwrap();
        drop(output);
        let mut quiet = discover();
        // Model a file that has been quiet for long enough without sleeping or changing its stamp.
        quiet[0].modified_at = Some(chrono::Utc::now() - chrono::TimeDelta::seconds(60));
        let quiet_key = TotalKey::of(&quiet[0]).unwrap();
        catalog.install(quiet, true).unwrap();
        let snapshot = catalog.snapshot().unwrap();
        assert_eq!(snapshot.figures(&quiet_key), Some(&previous));
        let (_, stop) = watch::channel(false);
        let (batch, _, _) = worker.next(&snapshot, &stop, None, || {
            panic!("stable file requested a scan")
        });
        assert!(catalog
            .install_worker_batch(batch, false)
            .unwrap()
            .is_some());
        let snapshot = catalog.snapshot().unwrap();
        let current = snapshot.exact_figures(&quiet_key).unwrap();
        assert_eq!(current.calls.as_ref().unwrap().count, 8);
        assert!(!snapshot.has_previous_figures());
        let cached = worker.cache.as_ref().unwrap().read_all().unwrap();
        assert_eq!(
            cached[&job.reference],
            (quiet_key.cache_identity().unwrap(), current.clone())
        );
    }

    #[test]
    fn a_raced_read_does_not_publish_an_invalid_complete_line() {
        let temporary = tempfile::tempdir().unwrap();
        let root = fs::canonicalize(temporary.path()).unwrap();
        let path = root.join("session.jsonl");
        fs::write(&path, PI_LOG).unwrap();
        let sessions = super::super::catalog::discover(&root, None).unwrap();
        let key = TotalKey::of(&sessions[0]).unwrap();
        let mut output = fs::OpenOptions::new().append(true).open(path).unwrap();
        let read = key.read(false, None, || writeln!(output, "{{invalid JSON").unwrap());
        assert!(matches!(read, ReadResult::Changed(None)));
    }

    const CODEX_LOG: &str = include_str!(concat!(
        "../../fixtures/codex/home/sessions/2026/10/01/",
        "rollout-2026-10-01T10-00-00-01a10000-0000-7000-8000-000000000001.jsonl"
    ));

    fn figures_after_append(
        reader: FileReader,
        log: &str,
        appended: &str,
    ) -> Option<SessionTotals> {
        let temporary = tempfile::tempdir().unwrap();
        let path = temporary.path().join("session.jsonl");
        fs::write(&path, format!("{}\n", log.trim_end_matches(['\r', '\n']))).unwrap();
        let stamp = FileStamp::of(&fs::metadata(&path).unwrap());
        let key = TotalKey {
            locator: SessionLocator::File(FileLocator {
                path: path.clone(),
                reader,
            }),
            size: Some(stamp.byte_size),
            modified: stamp.modified_nanos,
            database_revision: None,
            database_instance: None,
            started_ms: None,
        };
        let mut appended_in_hook = false;
        let read = key.read(false, None, || {
            let mut output = fs::OpenOptions::new().append(true).open(&path).unwrap();
            output.write_all(appended.as_bytes()).unwrap();
            appended_in_hook = true;
        });
        assert!(appended_in_hook);
        let ReadResult::Changed(figures) = read else {
            panic!("the file changed during the read");
        };
        figures
    }

    #[test]
    fn codex_snapshot_reads_calls_and_cost() {
        let figures = figures_after_append(FileReader::Codex, CODEX_LOG, "{unfinished").unwrap();
        assert!(figures.calls.unwrap().count > 0);
        let Some(SessionTotal::Estimate { summary }) = figures.cost else {
            panic!("missing estimate")
        };
        assert!(summary.api_equivalent.low.unwrap() > 0.0);
    }

    #[test]
    fn codex_snapshot_rejects_an_invalid_complete_line() {
        assert!(figures_after_append(FileReader::Codex, CODEX_LOG, "{invalid\n").is_none());
    }

    fn fixture_files(dir: &Path, paths: &mut Vec<PathBuf>) {
        for entry in fs::read_dir(dir).unwrap() {
            let entry = entry.unwrap();
            if entry.file_type().unwrap().is_dir() {
                fixture_files(&entry.path(), paths);
            } else {
                paths.push(entry.path());
            }
        }
    }

    #[test]
    fn figures_and_prompt_text_match_full_load_for_every_fixture() {
        use crate::{claude_code::FileKind, domain::Harness};

        let base = Path::new(env!("CARGO_MANIFEST_DIR")).join("fixtures");
        let traced = tempfile::tempdir().unwrap();
        let database = traced
            .path()
            .join("vscode-copilot/User/globalStorage/github.copilot-chat/agent-traces.db");
        fs::create_dir_all(database.parent().unwrap()).unwrap();
        rusqlite::Connection::open(database)
            .unwrap()
            .execute_batch(include_str!("../../fixtures/vscode-copilot/traces.sql"))
            .unwrap();
        let mut paths = Vec::new();
        fixture_files(&base, &mut paths);
        paths.sort();
        let mut compared = HashSet::new();
        for path in paths {
            let relative = path.strip_prefix(&base).unwrap();
            let compressed = crate::codex::is_compressed(&path);
            if !compressed && path.extension().and_then(|ext| ext.to_str()) != Some("jsonl") {
                continue;
            }
            let reader = if relative.starts_with("pi") || relative.starts_with("typed-prompts/pi") {
                FileReader::Pi
            } else if relative.starts_with("claude-code")
                || relative.starts_with("typed-prompts/claude")
            {
                let kind = if path.parent().unwrap().ends_with("subagents") {
                    FileKind::Subagent
                } else {
                    FileKind::Main
                };
                FileReader::ClaudeCode(kind)
            } else if (relative.starts_with("codex") || relative.starts_with("typed-prompts/codex"))
                && !relative.ends_with("session_index.jsonl")
            {
                FileReader::Codex
            } else if relative.starts_with("copilot")
                || relative.starts_with("typed-prompts/copilot")
            {
                FileReader::Copilot
            } else if relative.starts_with("vscode-copilot")
                || relative.starts_with("typed-prompts/vscode")
            {
                FileReader::VsCodeCopilot
            } else {
                continue;
            };
            if relative.starts_with("vscode-copilot") {
                let copy = traced.path().join(relative);
                fs::create_dir_all(copy.parent().unwrap()).unwrap();
                fs::copy(&path, &copy).unwrap();
                compared.extend(assert_file_figures(FileLocator { path: copy, reader }));
            }
            compared.extend(assert_file_figures(FileLocator { path, reader }));
        }
        for harness in [
            Harness::Pi,
            Harness::ClaudeCode,
            Harness::Codex,
            Harness::Copilot,
            Harness::VsCodeCopilot,
        ] {
            assert!(
                compared.contains(&harness),
                "no fixture with calls compared for {harness:?}"
            );
        }
    }

    fn assert_file_figures(file: FileLocator) -> Option<crate::domain::Harness> {
        let compressed =
            file.reader == FileReader::Codex && crate::codex::is_compressed(&file.path);
        let stamp = FileStamp::of(&fs::metadata(&file.path).unwrap());
        let full = crate::source::load_file(&file).ok();
        if let Ok(figures_only) = crate::source::load_file_for_figures(&file) {
            assert!(figures_only.context_items.is_empty(), "{:?}", file.path);
            assert!(
                figures_only
                    .model_calls
                    .iter()
                    .all(|call| call.context_item_ids.is_empty()),
                "{:?}",
                file.path
            );
        }
        let session = full.as_ref().map(|loaded| &loaded.normalized);
        let key = TotalKey {
            locator: SessionLocator::File(file.clone()),
            size: Some(stamp.byte_size),
            modified: stamp.modified_nanos,
            database_revision: None,
            database_instance: None,
            started_ms: None,
        };
        let ReadResult::Current(read) = key.read(true, None, || {}) else {
            panic!("fixture changed: {:?}", file.path);
        };
        assert_eq!(read.figures, file_figures(session), "{:?}", file.path);
        assert_eq!(
            read.prompts,
            Some(file_prompt_text(session)),
            "{:?}",
            file.path
        );
        assert_eq!(
            key.read_snapshot(&file),
            session
                .filter(|_| !compressed)
                .map(|session| file_figures(Some(session))),
            "{:?}",
            file.path
        );
        session
            .filter(|session| !session.model_calls.is_empty())
            .map(|session| session.source.kind)
    }

    #[test]
    fn figures_match_analysis_for_every_file_harness() {
        let base = Path::new(env!("CARGO_MANIFEST_DIR")).join("fixtures");
        let fixtures = [
            (FileReader::Pi, "pi/session-cost.jsonl"),
            (
                FileReader::ClaudeCode(crate::claude_code::FileKind::Main),
                "claude-code/projects/-synthetic-project/subagent-parent.jsonl",
            ),
            (
                FileReader::ClaudeCode(crate::claude_code::FileKind::Subagent),
                "claude-code/projects/-synthetic-project/subagent-parent/subagents/agent-a16.jsonl",
            ),
            (
                FileReader::Codex,
                concat!(
                    "codex/home/sessions/2026/10/01/",
                    "rollout-2026-10-01T10-00-00-01a10000-0000-7000-8000-000000000001.jsonl"
                ),
            ),
            (
                FileReader::Copilot,
                "copilot/home/session-state/1c000000-0000-4000-8000-000000000001/events.jsonl",
            ),
            (
                FileReader::VsCodeCopilot,
                "vscode-copilot/User/workspaceStorage/0a1b2c3d/chatSessions/11111111-agent.jsonl",
            ),
        ];
        let mut mixed = false;
        let mut unpriced = false;
        for (reader, relative) in fixtures {
            let path = base.join(relative);
            let stamp = FileStamp::of(&fs::metadata(&path).unwrap());
            let file = FileLocator { path, reader };
            let loaded = crate::source::load_file(&file).unwrap();
            let key = TotalKey {
                locator: SessionLocator::File(file),
                size: Some(stamp.byte_size),
                modified: stamp.modified_nanos,
                database_revision: None,
                database_instance: None,
                started_ms: None,
            };
            let ReadResult::Current(read) = key.read(false, None, || {}) else {
                panic!("fixture changed")
            };
            let Some(SessionTotal::Estimate { summary }) = read.figures.cost else {
                panic!("missing estimate for {reader:?}")
            };
            let analysis = crate::analysis::analyze(
                loaded.normalized,
                crate::analysis::AnalysisConfig {
                    tokenization: crate::analysis::TokenizationPolicy::Heuristic,
                    perf_diagnostics: false,
                },
            )
            .unwrap();
            assert_eq!(summary, analysis.session.cost_summary.totals, "{reader:?}");
            mixed |= summary.billed.calls > 0 && summary.api_equivalent.calls > 0;
            unpriced |= summary.unknown_calls > 0;
        }
        assert!(mixed, "fixtures must exercise mixed billing");
        assert!(unpriced, "fixtures must exercise unpriced calls");
    }
}
