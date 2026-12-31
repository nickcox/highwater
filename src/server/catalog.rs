use super::{
    opencode_prompts::PromptBatch,
    totals::{daily, SessionTotals, TotalKey},
    AppError, OpenCodeListing, SessionFile,
};
use crate::source::SessionLocator;
use chrono::{DateTime, Utc};
use serde_json::Value;
use std::{
    collections::{HashMap, HashSet},
    fs::{self, File},
    io::{BufRead, BufReader, Read},
    path::{Path, PathBuf},
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc, RwLock,
    },
    time::SystemTime,
};

#[cfg(test)]
mod tests;

#[derive(Debug, Clone)]
pub(super) struct CatalogSnapshot {
    pub(super) generation: String,
    pub(super) revision: u64,
    pub(super) prompt_revision: u64,
    pub(super) figures_enabled: bool,
    pub(super) sessions: Arc<[SessionFile]>,
    pub(super) complete: bool,
    pub(super) statistics_scan: Option<u64>,
    pub(super) statistics_rescan: u64,
    pub(super) statistics: Option<Arc<daily::Snapshot>>,
    total_keys: Arc<HashMap<SessionLocator, TotalKey>>,
    /// An entry means the worker checked this stamp; its missing figures were not found.
    totals: Arc<HashMap<TotalKey, SessionTotals>>,
    /// Figures kept while a growing file or a newer database revision is read.
    previous_totals: Arc<HashMap<SessionLocator, SessionTotals>>,
}

pub(super) enum DisplayFigures<'a> {
    Disabled,
    Pending,
    CheckedWithoutFigures,
    Available(&'a SessionTotals),
}

impl CatalogSnapshot {
    fn invalidate_statistics(&mut self) {
        // Reject late publications even when the same calendar subsequently returns.
        self.statistics_scan = self.statistics_scan.map(|scan| scan + 1);
        self.statistics = None;
    }

    pub(super) fn total_key(&self, locator: &SessionLocator) -> Option<&TotalKey> {
        self.total_keys.get(locator)
    }

    pub(super) fn exact_figures(&self, key: &TotalKey) -> Option<&SessionTotals> {
        self.totals.get(key)
    }

    pub(super) fn display_figures(&self, locator: &SessionLocator) -> DisplayFigures<'_> {
        if !self.figures_enabled {
            return DisplayFigures::Disabled;
        }
        let Some(key) = self.total_key(locator) else {
            return DisplayFigures::CheckedWithoutFigures;
        };
        self.figures(key)
            .map_or(DisplayFigures::Pending, DisplayFigures::Available)
    }

    pub(super) fn figures(&self, key: &TotalKey) -> Option<&SessionTotals> {
        self.exact_figures(key)
            .or_else(|| self.previous_totals.get(key.locator()))
    }

    #[cfg(test)]
    pub(super) fn has_exact_figures(&self) -> bool {
        !self.totals.is_empty()
    }

    #[cfg(test)]
    pub(super) fn has_previous_figures(&self) -> bool {
        !self.previous_totals.is_empty()
    }
}

pub(super) fn resolve_session<'a>(
    sessions: &'a [SessionFile],
    id: &str,
) -> Result<&'a SessionFile, AppError> {
    let mut matches = sessions.iter().filter(|session| session.id == id);
    let session = matches.next().ok_or(AppError::NotFound)?;
    if matches.next().is_some() {
        return Err(AppError::AmbiguousSession);
    }
    Ok(session)
}

fn total_keys(sessions: &[SessionFile]) -> HashMap<SessionLocator, TotalKey> {
    sessions
        .iter()
        .filter_map(TotalKey::of)
        .map(|key| (key.locator().clone(), key))
        .collect()
}

#[derive(Debug)]
pub(super) struct SessionCatalog {
    pub(super) lazy: Option<super::sources::lazy::Discovery>,
    snapshot: RwLock<CatalogSnapshot>,
    pub(super) sessions_changed: tokio::sync::Notify,
    pub(super) first_list_served: tokio::sync::Notify,
    pub(super) prompt_sources_changed: tokio::sync::Notify,
}

impl SessionCatalog {
    #[cfg(test)]
    pub(super) fn new(generation: String, sessions: Vec<SessionFile>, complete: bool) -> Self {
        Self::with_figures(generation, sessions, complete, true)
    }

    pub(super) fn with_figures(
        generation: String,
        sessions: Vec<SessionFile>,
        complete: bool,
        figures_enabled: bool,
    ) -> Self {
        Self {
            lazy: None,
            snapshot: RwLock::new(CatalogSnapshot {
                generation,
                revision: 0,
                prompt_revision: 0,
                figures_enabled,
                complete,
                statistics_scan: None,
                statistics_rescan: 0,
                statistics: None,
                total_keys: Arc::new(total_keys(&sessions)),
                totals: Arc::default(),
                previous_totals: Arc::default(),
                sessions: Arc::from(sessions.into_boxed_slice()),
            }),
            sessions_changed: tokio::sync::Notify::new(),
            first_list_served: tokio::sync::Notify::new(),
            prompt_sources_changed: tokio::sync::Notify::new(),
        }
    }

    pub(super) fn snapshot(&self) -> Result<CatalogSnapshot, AppError> {
        self.snapshot
            .read()
            .map(|snapshot| snapshot.clone())
            .map_err(|_| AppError::Message("session catalogue is unavailable".into()))
    }

    /// Activate once, then poll without waiting for source reads. Calendar checks
    /// involve system files, so keep them off the async executor.
    #[cfg(test)]
    pub(super) async fn statistics(&self) -> Result<CatalogSnapshot, AppError> {
        self.home_snapshot().await.map(|(snapshot, _)| snapshot)
    }

    pub(super) async fn home_snapshot(
        &self,
    ) -> Result<(CatalogSnapshot, Option<daily::Calendar>), AppError> {
        let calendar = tokio::task::spawn_blocking(daily::local)
            .await
            .map_err(|_| AppError::Message("calendar worker failed".into()))?;
        let mut snapshot = self
            .snapshot
            .write()
            .map_err(|_| AppError::Message("session catalogue is unavailable".into()))?;
        if !snapshot.figures_enabled {
            return Ok((snapshot.clone(), calendar));
        }
        snapshot.statistics_scan.get_or_insert(0);
        if snapshot
            .statistics
            .as_ref()
            .is_some_and(|s| Some(&s.calendar) != calendar.as_ref())
        {
            snapshot.invalidate_statistics();
        }
        if calendar.is_some() && snapshot.statistics.is_none() {
            self.sessions_changed.notify_one();
        }
        Ok((snapshot.clone(), calendar))
    }

    pub(super) fn publish_statistics(&self, scan: u64, result: Option<Arc<daily::Snapshot>>) {
        if let Ok(mut snapshot) = self.snapshot.write() {
            if snapshot.statistics_scan != Some(scan) {
                return;
            }
            let Some(mut result) = result else {
                snapshot.invalidate_statistics();
                return;
            };
            if snapshot
                .statistics
                .as_ref()
                .is_none_or(|old| old.revision < result.revision)
            {
                if let Some(old) = &snapshot.statistics {
                    daily::Snapshot::keep_earlier(&mut result, old);
                    // A new revision would make pages reload for nothing.
                    if old.shows_the_same(&result) {
                        return;
                    }
                }
                snapshot.statistics = Some(result);
            }
        }
    }

    #[cfg(test)]
    pub(super) fn poison_for_test(&self) {
        let panic_result = std::panic::catch_unwind(|| {
            let _guard = self.snapshot.write().expect("catalogue lock");
            panic!("poison catalogue for install failure test");
        });
        assert!(panic_result.is_err());
    }

    pub(super) fn install(
        &self,
        mut sessions: Vec<SessionFile>,
        complete: bool,
    ) -> Result<bool, AppError> {
        let mut snapshot = self
            .snapshot
            .write()
            .map_err(|_| AppError::Message("session catalogue is unavailable".into()))?;
        let completeness_changed = snapshot.complete != complete;
        if completeness_changed {
            snapshot.complete = complete;
            self.sessions_changed.notify_one();
        }
        // Retry pending reads after a scan, including recovery with the same listing.
        self.prompt_sources_changed.notify_one();
        let first_prompts: HashMap<_, _> = snapshot
            .sessions
            .iter()
            .filter_map(|session| Some(((&session.locator, session.opencode?.instance), session)))
            .collect();
        for session in &mut sessions {
            if let Some(previous) = session
                .opencode
                .and_then(|state| first_prompts.get(&(&session.locator, state.instance)))
            {
                session.carry_first_prompt(previous);
            }
        }
        let changed = snapshot.sessions.as_ref() != sessions.as_slice();
        if snapshot.statistics_scan.is_some() {
            if changed || completeness_changed {
                // Reject publications for the old listing.
                snapshot.statistics_scan = snapshot.statistics_scan.map(|scan| scan + 1);
                self.sessions_changed.notify_one();
            } else {
                // A retained listing can hide database changes. The worker also
                // checks sidecars and retries interrupted pruning after a scan.
                snapshot.statistics_rescan += 1;
                self.sessions_changed.notify_one();
            }
        }
        if !changed {
            return Ok(false);
        }
        snapshot.revision = snapshot
            .revision
            .checked_add(1)
            .ok_or_else(|| AppError::Message("session catalogue revision exhausted".into()))?;
        snapshot.prompt_revision = snapshot.revision;
        let keys = total_keys(&sessions);
        let old_keys = Arc::clone(&snapshot.total_keys);
        if let Some(published) = &snapshot.statistics {
            let relisted = published.relisted(&snapshot.sessions, &sessions, |old, new| {
                let was = old_keys.get(old.source_locator());
                let is = keys.get(new.source_locator());
                if was == is && old.parent_reference.is_some() == new.parent_reference.is_some() {
                    daily::Listed::Unchanged
                } else if old.parent_reference == new.parent_reference
                    && is.zip(was).is_some_and(|(is, was)| is.supersedes(was))
                {
                    daily::Listed::Newer
                } else {
                    daily::Listed::Replaced
                }
            });
            snapshot.statistics = Some(Arc::new(relisted));
        }
        let previous = Arc::make_mut(&mut snapshot.previous_totals);
        previous.retain(|locator, _| {
            keys.get(locator)
                .zip(old_keys.get(locator))
                .is_some_and(|(key, old)| key == old || key.supersedes(old))
        });
        let mut carried = Vec::new();
        Arc::make_mut(&mut snapshot.totals).retain(|key, figures| {
            let current = keys.get(key.locator());
            if current == Some(key) {
                return true;
            }
            if figures.calls.is_some() && current.is_some_and(|current| current.supersedes(key)) {
                carried.push((key.locator().clone(), figures.clone()));
            }
            false
        });
        Arc::make_mut(&mut snapshot.previous_totals).extend(carried);
        snapshot.total_keys = Arc::new(keys);
        snapshot.sessions = Arc::from(sessions.into_boxed_slice());
        self.sessions_changed.notify_one();
        Ok(true)
    }

    pub(super) fn install_first_prompts(
        &self,
        database: &Path,
        batch: &PromptBatch,
        mut prompts: HashMap<String, Option<String>>,
    ) -> Result<Option<u64>, AppError> {
        let mut snapshot = self
            .snapshot
            .write()
            .map_err(|_| AppError::Message("session catalogue is unavailable".into()))?;
        let updates: Vec<_> = snapshot
            .sessions
            .iter()
            .enumerate()
            .filter_map(|(index, session)| {
                let (
                    path,
                    native_id,
                    OpenCodeListing {
                        instance,
                        revision,
                        first_listed,
                        prompt_read,
                    },
                ) = session.opencode_listing()?;
                if path != database
                    || revision < batch.revision
                    || prompt_read
                    || instance != batch.instance
                    || batch.sessions.get(native_id) != Some(&first_listed)
                {
                    return None;
                }
                Some((index, prompts.remove(native_id)?))
            })
            .collect();
        if updates.is_empty() {
            return Ok(None);
        }
        let changed = updates.iter().any(|(_, prompt)| prompt.is_some());
        if changed {
            snapshot.revision = snapshot
                .revision
                .checked_add(1)
                .ok_or_else(|| AppError::Message("session catalogue revision exhausted".into()))?;
        }
        let sessions = Arc::make_mut(&mut snapshot.sessions);
        for (index, prompt) in updates {
            let session = &mut sessions[index];
            session.first_prompt = prompt;
            if let Some(state) = &mut session.opencode {
                state.prompt_read = true;
            }
        }
        Ok(changed.then_some(snapshot.revision))
    }

    pub(super) fn traces_changed(&self) -> Result<u64, AppError> {
        let mut snapshot = self
            .snapshot
            .write()
            .map_err(|_| AppError::Message("session catalogue is unavailable".into()))?;
        snapshot.revision = snapshot
            .revision
            .checked_add(1)
            .ok_or_else(|| AppError::Message("session catalogue revision exhausted".into()))?;
        Ok(snapshot.revision)
    }

    pub(super) fn install_worker_batch(
        &self,
        totals: super::totals::Batch,
        index_changed: bool,
    ) -> Result<Option<u64>, AppError> {
        if totals.is_empty() && !index_changed {
            return Ok(None);
        }
        let mut snapshot = self
            .snapshot
            .write()
            .map_err(|_| AppError::Message("session catalogue is unavailable".into()))?;
        let mut current = Vec::new();
        let mut previous = Vec::new();
        for (key, figures, exact) in totals {
            let Some(listed) = snapshot.total_keys.get(key.locator()) else {
                continue;
            };
            if exact && listed == &key {
                if snapshot.totals.get(&key) != Some(&figures) {
                    current.push((key, figures));
                }
            } else if figures.calls.is_some()
                && (listed == &key || listed.supersedes(&key))
                && !snapshot.totals.contains_key(listed)
                && snapshot.previous_totals.get(key.locator()) != Some(&figures)
            {
                previous.push((key.locator().clone(), figures));
            }
        }
        if current.is_empty() && previous.is_empty() && !index_changed {
            return Ok(None);
        }
        snapshot.revision = snapshot
            .revision
            .checked_add(1)
            .ok_or_else(|| AppError::Message("session catalogue revision exhausted".into()))?;
        if index_changed {
            snapshot.prompt_revision = snapshot.revision;
        }
        if !previous.is_empty() || !current.is_empty() {
            let previous_totals = Arc::make_mut(&mut snapshot.previous_totals);
            previous_totals.extend(previous);
            for (key, _) in &current {
                previous_totals.remove(key.locator());
            }
            Arc::make_mut(&mut snapshot.totals).extend(current);
        }
        Ok(Some(snapshot.revision))
    }
}

pub(super) fn canonical_source(path: &Path, option: &str, file: bool) -> Result<PathBuf, AppError> {
    use std::io::ErrorKind;
    let noun = if file { "file" } else { "folder" };
    let prefix = || format!("{option} {}", path.display());
    let explain = |error: std::io::Error| {
        let message = match error.kind() {
            ErrorKind::NotFound => format!("{noun} does not exist. Check the path and try again."),
            ErrorKind::PermissionDenied => {
                format!("permission denied. Check that Highwater can read this {noun}.")
            }
            _ => format!("could not read {noun}: {error}. Check the path and try again."),
        };
        AppError::Message(format!("{}: {message}", prefix()))
    };
    let canonical = fs::canonicalize(path).map_err(explain)?;
    let metadata = fs::metadata(&canonical).map_err(explain)?;
    if !(if file {
        metadata.is_file()
    } else {
        metadata.is_dir()
    }) {
        return Err(AppError::Message(format!(
            "{}: not a {noun}. Give the path to a {noun} instead.",
            prefix()
        )));
    }
    Ok(canonical)
}

#[derive(Clone)]
pub(super) struct ListingMetadata {
    first_prompt: Option<String>,
    has_responses: bool,
    reference: String,
    display_name: String,
    fallback_id: Option<String>,
    working_directory: Option<String>,
    started_at: Option<DateTime<Utc>>,
}

pub(super) fn session_name(
    name: Option<String>,
    directory: Option<&str>,
    id: Option<&str>,
    no_project_stem: Option<&str>,
) -> (String, Option<String>) {
    if let Some(name) = name {
        return (name, None);
    }
    let project = directory.and_then(|directory| {
        // Recorded paths can come from another OS. Keep backslashes in Unix paths.
        let (path, windows) = match directory.as_bytes() {
            [drive, b':', ..] if drive.is_ascii_alphabetic() => (&directory[2..], true),
            [b'\\', b'\\', ..] => (
                directory[2..].splitn(3, ['/', '\\']).nth(2).unwrap_or(""),
                true,
            ),
            _ => (directory, false),
        };
        path.rsplit(|ch| ch == '/' || (windows && ch == '\\'))
            .find(|&part| !matches!(part, "" | "."))
            .filter(|&part| part != "..")
    });
    let short_id = id
        .filter(|id| !id.is_empty())
        .map(|id| id.chars().take(8).collect::<String>());
    match (project, short_id) {
        (Some(project), Some(id)) => (format!("{project} · {id}"), Some(id)),
        (Some(project), None) => (project.to_owned(), Some(String::new())),
        (None, id) => {
            let title = no_project_stem
                .map(|stem| stem.chars().take(48).collect())
                .or(id)
                .unwrap_or_default();
            (title.clone(), Some(title))
        }
    }
}

#[cfg(test)]
fn session_listing_metadata(path: &Path, file_name: &str) -> std::io::Result<ListingMetadata> {
    read_listing_metadata(
        BufReader::with_capacity(128 * 1024, File::open(path)?),
        file_name,
    )
}

fn read_listing_metadata(
    mut reader: impl BufRead,
    file_name: &str,
) -> std::io::Result<ListingMetadata> {
    let mut raw = Vec::new();
    let mut bytes = 0_u64;
    let mut line_number = 0;
    let mut first_line = None;
    let mut header = None;
    let mut forked_at = None;
    let mut prompts = crate::domain::prompt::CataloguePrompt::default();
    let mut has_responses = false;
    let mut name = None;
    loop {
        const MAX_LISTING_BYTES: u64 = 1024 * 1024;
        let needs_header = line_number < 5 && header.is_none();
        let looking_for_messages = !prompts.has_own_or_task() || !has_responses;
        if !needs_header && (!looking_for_messages || bytes >= MAX_LISTING_BYTES) {
            break;
        }
        // Header detection needs complete lines. Otherwise one extra byte distinguishes
        // an oversized record from a final record without a newline at the limit.
        raw.clear();
        let limit = if needs_header {
            u64::MAX
        } else {
            MAX_LISTING_BYTES - bytes + 1
        };
        if reader.by_ref().take(limit).read_until(b'\n', &mut raw)? == 0 {
            break;
        }
        bytes = bytes.saturating_add(raw.len() as u64);
        line_number += 1;
        let Ok(line) = std::str::from_utf8(&raw) else {
            continue;
        };
        if line_number == 1 {
            first_line = Some(line.trim_end_matches(['\n', '\r']).to_owned());
        }
        let needs_messages = bytes <= MAX_LISTING_BYTES && looking_for_messages;
        if !needs_header && !needs_messages {
            break;
        }
        let Ok(value) = serde_json::from_str::<Value>(line) else {
            continue;
        };
        match value.get("type").and_then(Value::as_str) {
            Some("session") if needs_header => {
                forked_at = crate::pi::prompt::forked_at(&value);
                header = Some(value);
            }
            Some("session_info") => match &value["name"] {
                Value::Null => name = None,
                Value::String(text) => {
                    let text = text.trim();
                    name = (!text.is_empty()).then(|| text.chars().take(160).collect::<String>());
                }
                _ => {}
            },
            Some("message") if needs_messages => {
                has_responses |= value["message"]["role"] == "assistant";
                if !prompts.has_own_or_task() {
                    if let Some(prompt) = crate::pi::prompt::record(&value, forked_at) {
                        prompts.observe(prompt);
                    }
                }
            }
            _ => {}
        }
    }
    // Keep metadata from old untyped headers, but never use a title record as a header.
    let header = header.or_else(|| {
        first_line
            .as_deref()
            .and_then(|line| serde_json::from_str::<Value>(line).ok())
            .filter(|value| value.get("type").is_none())
    });
    let native_id = header
        .as_ref()
        .filter(|value| value.get("type").and_then(Value::as_str) == Some("session"))
        .and_then(|value| value.get("id"))
        .and_then(Value::as_str)
        .filter(|id| !id.is_empty());
    let mut hasher = blake3::Hasher::new_derive_key("Highwater Pi session reference v1");
    if let Some(id) = native_id {
        hasher.update(b"id\0");
        hasher.update(id.as_bytes());
    } else {
        // Use a header-based fallback so invalid files remain discoverable without exposing a path.
        hasher.update(b"header\0");
        hasher.update(first_line.as_deref().unwrap_or_default().as_bytes());
    }
    let digest = hasher.finalize().to_hex();
    let reference = format!("pi-{}", &digest.as_str()[..12]);
    let working_directory = header
        .as_ref()
        .and_then(|value| value.get("cwd"))
        .and_then(Value::as_str)
        .map(str::to_owned);
    let started_at = header
        .as_ref()
        .and_then(|value| value.get("timestamp"))
        .and_then(Value::as_str)
        .and_then(|timestamp| timestamp.parse::<DateTime<Utc>>().ok());
    let stem = file_name.strip_suffix(".jsonl").unwrap_or(file_name);
    let suffix = stem.rsplit_once('_').map(|(_, suffix)| suffix);
    // The browser adds the start time in the viewer's own time zone.
    let (display_name, fallback_id) =
        session_name(name, working_directory.as_deref(), suffix, Some(stem));
    Ok(ListingMetadata {
        first_prompt: prompts.finish(),
        has_responses,
        reference,
        display_name,
        fallback_id,
        working_directory,
        started_at,
    })
}

#[derive(Debug, thiserror::Error)]
pub(super) enum ScanError {
    #[error("transient catalogue discovery failure: {0}")]
    Transient(String),
    #[error("catalogue discovery cancelled")]
    Cancelled,
}

pub(super) struct PiFile {
    path: PathBuf,
    pub(super) modified: Option<SystemTime>,
    pub(super) stamp: crate::discovery::FileStamp,
}
impl crate::discovery::ListedFile for PiFile {
    fn path(&self) -> &Path {
        &self.path
    }
    fn stamp(&self) -> crate::discovery::FileStamp {
        self.stamp
    }
}
pub(super) type PiListingCache = crate::discovery::ListingCache<ListingMetadata>;

#[cfg(test)]
pub(super) fn discover(
    root: &Path,
    cancelled: Option<&AtomicBool>,
) -> Result<Vec<SessionFile>, ScanError> {
    discover_cached(root, cancelled, &mut PiListingCache::default())
}

pub(super) fn discover_cached(
    root: &Path,
    cancelled: Option<&AtomicBool>,
    cache: &mut PiListingCache,
) -> Result<Vec<SessionFile>, ScanError> {
    let files = pi_files(root, cancelled)?;
    cache.retain(&files);
    let mut output = Vec::new();
    for file in &files {
        if cancelled.is_some_and(|value| value.load(Ordering::Acquire)) {
            return Err(ScanError::Cancelled);
        }
        if let Some(entry) = pi_entry(file, cache, |path| File::open(path))? {
            output.push(entry);
        }
    }
    output.sort_by(|left, right| {
        right
            .modified_nanos
            .cmp(&left.modified_nanos)
            .then_with(|| left.id.cmp(&right.id))
    });
    Ok(output)
}

pub(super) fn pi_files(
    root: &Path,
    cancelled: Option<&AtomicBool>,
) -> Result<Vec<PiFile>, ScanError> {
    let mut identities = HashSet::new();
    let mut files = Vec::new();
    fn walk(
        root: &Path,
        path: &Path,
        identities: &mut HashSet<PathBuf>,
        cancelled: Option<&AtomicBool>,
        files: &mut Vec<PiFile>,
    ) -> Result<(), ScanError> {
        if cancelled.is_some_and(|value| value.load(Ordering::Acquire)) {
            return Err(ScanError::Cancelled);
        }
        let entries =
            fs::read_dir(path).map_err(|error| ScanError::Transient(error.to_string()))?;
        for entry in entries {
            if cancelled.is_some_and(|value| value.load(Ordering::Acquire)) {
                return Err(ScanError::Cancelled);
            }
            let entry = entry.map_err(|error| ScanError::Transient(error.to_string()))?;
            let candidate = entry.path();
            let file_type = entry
                .file_type()
                .map_err(|error| ScanError::Transient(error.to_string()))?;
            if file_type.is_symlink() {
                continue;
            }
            if file_type.is_dir() {
                walk(root, &candidate, identities, cancelled, files)?;
                continue;
            }
            if !file_type.is_file()
                || candidate
                    .extension()
                    .and_then(|extension| extension.to_str())
                    != Some("jsonl")
            {
                continue;
            }
            let before = fs::symlink_metadata(&candidate)
                .map_err(|error| ScanError::Transient(error.to_string()))?;
            if !before.file_type().is_file() {
                return Err(ScanError::Transient(
                    "session entry changed type during discovery".into(),
                ));
            }
            let canonical = fs::canonicalize(&candidate)
                .map_err(|error| ScanError::Transient(error.to_string()))?;
            if !canonical.starts_with(root) {
                return Err(ScanError::Transient(
                    "session entry escaped the watched root".into(),
                ));
            }
            // Windows directory entries can still show the size before an append.
            // Use the same fresh metadata for the listing and the worker's revision.
            let metadata = fs::symlink_metadata(&candidate)
                .map_err(|error| ScanError::Transient(error.to_string()))?;
            if !metadata.file_type().is_file() {
                return Err(ScanError::Transient(
                    "session entry changed type during discovery".into(),
                ));
            }
            if !identities.insert(canonical.clone()) {
                continue;
            }
            files.push(PiFile {
                path: canonical,
                stamp: crate::discovery::FileStamp::of(&metadata),
                modified: metadata.modified().ok(),
            });
        }
        Ok(())
    }
    walk(root, root, &mut identities, cancelled, &mut files)?;
    Ok(files)
}

pub(super) fn pi_entry(
    file: &PiFile,
    cache: &mut PiListingCache,
    open: impl FnOnce(&Path) -> std::io::Result<File>,
) -> Result<Option<SessionFile>, ScanError> {
    let canonical = &file.path;
    let file_name = canonical
        .file_name()
        .and_then(|name| name.to_str())
        .unwrap_or_default()
        .to_owned();
    let listing = cache
        .listing(file, |file| {
            read_listing_metadata(
                BufReader::with_capacity(128 * 1024, open(&file.path)?),
                &file_name,
            )
        })
        .map_err(|error| ScanError::Transient(error.to_string()))?;
    let Some(listing) = listing.filter(|listing| listing.has_responses) else {
        return Ok(None);
    };
    let locator = crate::source::SessionLocator::File(crate::source::FileLocator {
        path: canonical.clone(),
        reader: crate::source::FileReader::Pi,
    });
    Ok(Some(SessionFile {
        git_branch: None,
        git_branches: Vec::new(),
        first_prompt: listing.first_prompt,
        id: listing.reference,
        path: canonical.to_string_lossy().into_owned(),
        file_name,
        display_name: listing.display_name,
        fallback_id: listing.fallback_id,
        working_directory: listing.working_directory,
        started_at: listing.started_at,
        last_activity_at: None,
        byte_size: Some(file.stamp.byte_size),
        modified_at: file.modified.map(DateTime::<Utc>::from),
        modified_nanos: file.stamp.modified_nanos,
        harness: locator.harness(),
        parent_reference: None,
        forked_from_reference: None,
        subagent_type: None,
        locator,
        opencode: None,
    }))
}
