//! Snapshot-based reads of legacy and modern OpenCode SQLite session layouts.
//!
//! No auth, account, permission, event payload, or credential tables are read.
//! Connections are reopened for each read, so database replacement cannot leave
//! a persistent connection pointing at an old inode.

use super::replay;
use crate::domain::{NormalizedModelCall, MAX_SAFE_JSON_INTEGER};
use rusqlite::{limits::Limit, Connection, ErrorCode, OpenFlags, Transaction};
use serde_json::Value;
use std::{
    collections::{HashMap, HashSet},
    path::Path,
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc,
    },
    time::Duration,
};
use thiserror::Error;

mod modern;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum Generation {
    Legacy,
    Modern,
}

#[derive(Clone, Copy)]
enum Layout {
    Legacy,
    Modern,
    Mixed,
}

#[derive(Clone, Copy)]
enum SessionSelection {
    All,
    ById,
}

const BUSY_TIMEOUT: Duration = Duration::from_millis(250);
const MAX_SQLITE_VALUE_BYTES: i32 = 32 * 1024 * 1024;
const MAX_SNAPSHOT_BYTES: usize = 256 * 1024 * 1024;
const MAX_ROWS: usize = 200_000;
const MAX_SESSIONS: usize = 50_000;

#[derive(Debug, Error)]
pub(crate) enum StorageError {
    #[error("opencode database is busy")]
    Busy,
    #[error("opencode database is corrupt")]
    Corrupt,
    #[error("opencode database cannot be read")]
    Database(#[source] rusqlite::Error),
    #[error("opencode database metadata cannot be read")]
    Io(#[source] std::io::Error),
    #[error("opencode storage layout is unsupported")]
    UnsupportedLayout,
    #[error("opencode session was not found")]
    NotFound,
    #[error("opencode session contains invalid records")]
    InvalidRecords,
    #[error("opencode storage read exceeds its budget")]
    BudgetExceeded,
    #[error("opencode storage read was cancelled")]
    Cancelled,
}

impl From<rusqlite::Error> for StorageError {
    fn from(error: rusqlite::Error) -> Self {
        match &error {
            rusqlite::Error::SqliteFailure(code, _) => match code.code {
                ErrorCode::DatabaseBusy | ErrorCode::DatabaseLocked => Self::Busy,
                ErrorCode::DatabaseCorrupt | ErrorCode::NotADatabase => Self::Corrupt,
                ErrorCode::TooBig => Self::BudgetExceeded,
                ErrorCode::OperationInterrupted => Self::Cancelled,
                _ => Self::Database(error),
            },
            _ => Self::Database(error),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) struct SessionMetadata {
    pub first_prompt: Option<String>,
    pub id: String,
    pub parent_id: Option<String>,
    pub directory: String,
    pub title: String,
    pub title_is_fallback: bool,
    pub version: String,
    pub created_at_ms: i64,
    pub updated_at_ms: i64,
    pub archived_at_ms: Option<i64>,
    pub revert: Option<Value>,
}

#[derive(Debug)]
#[cfg_attr(test, derive(PartialEq))]
pub(crate) struct MessageRecord {
    pub id: String,
    /// Modern row type and sequence are storage authority, not JSON fields.
    pub native_kind: Option<String>,
    pub sequence: Option<i64>,
    pub created_at_ms: i64,
    pub updated_at_ms: i64,
    pub data: Value,
    /// The legacy step's `total` is evidence for output and reasoning overlap, not a second usage
    /// record.
    pub legacy_step_tokens: Option<Value>,
    /// Parts are in source serializer order (ID), not modification time order.
    pub parts: Vec<PartRecord>,
}

#[derive(Debug)]
#[cfg_attr(test, derive(PartialEq))]
pub(crate) struct PartRecord {
    pub id: String,
    #[cfg_attr(not(test), expect(dead_code))]
    pub created_at_ms: i64,
    pub updated_at_ms: i64,
    pub data: Value,
}

#[derive(Debug)]
#[cfg_attr(test, derive(PartialEq))]
pub(crate) struct SessionSnapshot {
    pub metadata: SessionMetadata,
    pub generation: Generation,
    pub mixed_layout: bool,
    pub messages: Vec<MessageRecord>,
    /// Hash rows within the same read transaction to detect same-length edits and WAL-only commits
    /// that file metadata can miss.
    pub revision: blake3::Hash,
    pub source_bytes: usize,
}

fn cancelled(signal: Option<&AtomicBool>) -> Result<(), StorageError> {
    if signal.is_some_and(|signal| signal.load(Ordering::Acquire)) {
        return Err(StorageError::Cancelled);
    }
    Ok(())
}

fn open(path: &Path, signal: Option<Arc<AtomicBool>>) -> Result<Connection, StorageError> {
    open_database(path, signal, false)
}

fn open_database(
    path: &Path,
    signal: Option<Arc<AtomicBool>>,
    lazy: bool,
) -> Result<Connection, StorageError> {
    cancelled(signal.as_deref())?;
    let mut flags = OpenFlags::SQLITE_OPEN_READ_ONLY | OpenFlags::SQLITE_OPEN_NO_MUTEX;
    if lazy {
        flags |= OpenFlags::SQLITE_OPEN_NOFOLLOW;
    }
    // Deliberately do not enable SQLITE_OPEN_URI: a filename must never opt into
    // immutable=1 (which would ignore active WAL commits) or writable URI flags.
    let mut connection = Connection::open_with_flags(path, flags)?;
    connection.busy_timeout(BUSY_TIMEOUT)?;
    connection.set_limit(Limit::SQLITE_LIMIT_LENGTH, MAX_SQLITE_VALUE_BYTES)?;
    if let Some(signal) = signal {
        connection.progress_handler(1_000, Some(move || signal.load(Ordering::Acquire)))?;
    }
    Ok(connection)
}

#[cfg(test)]
#[test]
fn progress_handler_interrupts_a_query_after_open() {
    let directory = tempfile::tempdir().unwrap();
    let path = directory.path().join("session.db");
    Connection::open(&path).unwrap();
    let signal = Arc::new(AtomicBool::new(false));
    let connection = open(&path, Some(Arc::clone(&signal))).unwrap();

    signal.store(true, Ordering::Release);
    let query = "WITH RECURSIVE numbers(n) AS (
        VALUES(1) UNION ALL SELECT n + 1 FROM numbers WHERE n < 10000
    ) SELECT sum(n) FROM numbers";
    let error = connection
        .query_row(query, [], |row| row.get::<_, i64>(0))
        .unwrap_err();
    assert!(matches!(StorageError::from(error), StorageError::Cancelled));
}

fn table_columns(tx: &Transaction<'_>, table: &str) -> Result<HashSet<String>, StorageError> {
    // All callers pass compile-time allowlisted names. Reject views: these are
    // stored rows, not arbitrary expressions masquerading as the expected schema.
    let mut statement = tx.prepare("SELECT type FROM sqlite_schema WHERE name = ?1")?;
    let mut rows = statement.query([table])?;
    let Some(row) = rows.next()? else {
        return Err(StorageError::UnsupportedLayout);
    };
    if row.get::<_, String>(0)? != "table" {
        return Err(StorageError::UnsupportedLayout);
    }
    let mut statement = tx.prepare("SELECT name FROM pragma_table_info(?1)")?;
    let names = statement.query_map([table], |row| row.get::<_, String>(0))?;
    names.collect::<Result<HashSet<_>, _>>().map_err(Into::into)
}

fn exists(tx: &Transaction<'_>, table: &str) -> Result<bool, StorageError> {
    Ok(tx.query_row(
        "SELECT EXISTS(SELECT 1 FROM sqlite_schema WHERE name = ?1)",
        [table],
        |row| row.get(0),
    )?)
}

fn validate_layout(tx: &Transaction<'_>) -> Result<Layout, StorageError> {
    let legacy = exists(tx, "session")?;
    let modern = exists(tx, "session_v2")?;
    if !legacy && !modern {
        return Err(StorageError::UnsupportedLayout);
    }
    if legacy {
        for (table, required) in [
            (
                "session",
                &[
                    "id",
                    "parent_id",
                    "directory",
                    "title",
                    "version",
                    "time_created",
                    "time_updated",
                    "time_archived",
                    "revert",
                ][..],
            ),
            (
                "message",
                &["id", "session_id", "time_created", "time_updated", "data"][..],
            ),
            (
                "part",
                &[
                    "id",
                    "message_id",
                    "session_id",
                    "time_created",
                    "time_updated",
                    "data",
                ][..],
            ),
        ] {
            let columns = table_columns(tx, table)?;
            if required.iter().any(|column| !columns.contains(*column)) {
                return Err(StorageError::UnsupportedLayout);
            }
        }
    }
    if modern {
        for (table, required) in [
            (
                "session_v2",
                &[
                    "id",
                    "parent_id",
                    "directory",
                    "title",
                    "version",
                    "time_created",
                    "time_updated",
                    "time_archived",
                    "revert",
                ][..],
            ),
            (
                "session_message",
                &[
                    "id",
                    "session_id",
                    "type",
                    "seq",
                    "time_created",
                    "time_updated",
                    "data",
                ][..],
            ),
        ] {
            let columns = table_columns(tx, table)?;
            if required.iter().any(|column| !columns.contains(*column)) {
                return Err(StorageError::UnsupportedLayout);
            }
        }
    }
    let unsupported = if modern {
        &["session_context_epoch", "session_input"][..]
    } else {
        &["session_message", "session_context_epoch", "session_input"][..]
    };
    for table in unsupported {
        let exists: bool = tx.query_row(
            "SELECT EXISTS(SELECT 1 FROM sqlite_schema WHERE name = ?1)",
            [table],
            |row| row.get(0),
        )?;
        if exists {
            // An unsupported stored table may be empty; a view must never
            // execute arbitrary expressions merely to inspect population.
            table_columns(tx, table)?;
            // The table name comes only from the constant allowlist above, not user input.
            let populated: bool = tx.query_row(
                &format!("SELECT EXISTS(SELECT 1 FROM \"{table}\" LIMIT 1)"),
                [],
                |row| row.get(0),
            )?;
            if populated {
                return Err(StorageError::UnsupportedLayout);
            }
        }
    }
    Ok(match (legacy, modern) {
        (true, true) => Layout::Mixed,
        (false, true) => Layout::Modern,
        _ => Layout::Legacy,
    })
}

// Migration copies timestamps and IDs. A strictly newer legacy row wins; ties
// favour a modern projection. If the projection is absent, fall back to legacy
// only on a tie, not when v2 is newer (that could resurrect obsolete history).
const MODERN_SELECTED: &str = "SELECT s.id FROM session_v2 s WHERE
    NOT EXISTS (SELECT 1 FROM session o WHERE o.id = s.id AND o.time_updated > s.time_updated)
    AND (EXISTS (SELECT 1 FROM session_message m WHERE m.session_id = s.id)
         OR NOT EXISTS (SELECT 1 FROM session o JOIN message m ON m.session_id = o.id
                        WHERE o.id = s.id AND o.time_updated = s.time_updated))";

fn sessions_query(layout: Layout, selection: SessionSelection) -> String {
    let legacy = format!("SELECT {METADATA_COLUMNS}, 0 AS generation FROM session");
    let modern = format!("SELECT {METADATA_COLUMNS}, 1 AS generation FROM session_v2");
    match layout {
        Layout::Legacy => legacy,
        Layout::Modern => modern,
        Layout::Mixed => {
            let filter = match selection {
                SessionSelection::All => "",
                // Keep NULL IDs in the selection because they affect the legacy NOT IN test.
                SessionSelection::ById => " AND (s.id = ?1 OR s.id IS NULL)",
            };
            format!("{modern} WHERE id IN ({MODERN_SELECTED}{filter}) UNION ALL {legacy} WHERE id NOT IN ({MODERN_SELECTED}{filter})")
        }
    }
}

/// A session closed before its first prompt was sent may have nothing to chart, but still needs
/// validation. Each layout has its own message table.
fn has_responses(layout: Layout) -> String {
    let legacy = "EXISTS (SELECT 1 FROM message m WHERE m.session_id = s.id \
                  AND json_extract(m.data, '$.role') = 'assistant')";
    let modern = "EXISTS (SELECT 1 FROM session_message m WHERE m.session_id = s.id \
                  AND m.type = 'assistant')";
    match layout {
        Layout::Legacy => legacy.into(),
        Layout::Modern => modern.into(),
        Layout::Mixed => {
            format!("(s.generation = 0 AND {legacy}) OR (s.generation = 1 AND {modern})")
        }
    }
}

fn generation(row: &rusqlite::Row<'_>) -> Result<Generation, StorageError> {
    match row.get::<_, i64>(9)? {
        0 => Ok(Generation::Legacy),
        1 => Ok(Generation::Modern),
        _ => Err(StorageError::InvalidRecords),
    }
}

const METADATA_COLUMNS: &str =
    "id, parent_id, directory, title, version, time_created, time_updated, time_archived, revert";

fn metadata(row: &rusqlite::Row<'_>) -> Result<SessionMetadata, StorageError> {
    let revert = row.get::<_, Option<String>>(8)?;
    let title = row.get::<_, Option<String>>(3)?;
    let result = SessionMetadata {
        first_prompt: None,
        id: row.get(0)?,
        parent_id: row.get(1)?,
        directory: row.get(2)?,
        title_is_fallback: title.is_none(),
        title: title.unwrap_or_else(|| "Untitled session".into()),
        version: row.get(4)?,
        created_at_ms: row.get(5)?,
        updated_at_ms: row.get(6)?,
        archived_at_ms: row.get(7)?,
        revert: revert.as_deref().map(object).transpose()?,
    };
    if result.id.is_empty() || result.version.is_empty() || result.parent_id.as_deref() == Some("")
    {
        return Err(StorageError::InvalidRecords);
    }
    for instant in [
        Some(result.created_at_ms),
        Some(result.updated_at_ms),
        result.archived_at_ms,
    ]
    .into_iter()
    .flatten()
    {
        safe_instant(instant)?;
    }
    Ok(result)
}

fn safe_instant(value: i64) -> Result<(), StorageError> {
    if value.unsigned_abs() > MAX_SAFE_JSON_INTEGER {
        return Err(StorageError::InvalidRecords);
    }
    Ok(())
}

fn object(raw: &str) -> Result<Value, StorageError> {
    let value: Value = serde_json::from_str(raw).map_err(|_| StorageError::InvalidRecords)?;
    if !value.is_object() {
        return Err(StorageError::InvalidRecords);
    }
    Ok(value)
}

fn field(hasher: &mut blake3::Hasher, bytes: &[u8]) {
    // Length framing makes adjacent fields unambiguous, including embedded NUL.
    hasher.update(&(bytes.len() as u64).to_le_bytes());
    hasher.update(bytes);
}

fn optional_field(hasher: &mut blake3::Hasher, value: Option<&str>) {
    match value {
        Some(value) => {
            hasher.update(&[1]);
            field(hasher, value.as_bytes());
        }
        None => {
            hasher.update(&[0]);
        }
    }
}

fn charge(bytes: &mut usize, amount: usize, limit: usize) -> Result<(), StorageError> {
    *bytes = bytes
        .checked_add(amount)
        .filter(|bytes| *bytes <= limit)
        .ok_or(StorageError::BudgetExceeded)?;
    Ok(())
}

#[cfg(windows)]
pub(crate) type FileIdentity = same_file::Handle;

#[cfg(not(windows))]
#[derive(PartialEq, Eq)]
pub(crate) struct FileIdentity {
    #[cfg(unix)]
    device: u64,
    #[cfg(unix)]
    inode: u64,
    #[cfg(not(any(unix, windows)))]
    created: Option<std::time::SystemTime>,
}

#[cfg(windows)]
pub(crate) fn file_identity(path: &Path) -> Result<FileIdentity, StorageError> {
    same_file::Handle::from_path(path).map_err(StorageError::Io)
}

#[cfg(not(windows))]
pub(crate) fn file_identity(path: &Path) -> Result<FileIdentity, StorageError> {
    let metadata = std::fs::metadata(path).map_err(StorageError::Io)?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::MetadataExt;
        Ok(FileIdentity {
            device: metadata.dev(),
            inode: metadata.ino(),
        })
    }
    #[cfg(not(unix))]
    {
        Ok(FileIdentity {
            created: metadata.created().ok(),
        })
    }
}

#[derive(PartialEq, Eq)]
struct EmptyWalStamp {
    modified: std::time::SystemTime,
    #[cfg(unix)]
    changed: (i64, i64),
    length: u64,
}

fn empty_wal_stamp(path: &Path) -> Result<Option<EmptyWalStamp>, StorageError> {
    let mut wal = path.as_os_str().to_owned();
    wal.push("-wal");
    match std::fs::metadata(wal) {
        Ok(metadata) if metadata.len() < 32 => {}
        Ok(_) => return Ok(None),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(None),
        Err(error) => return Err(StorageError::Io(error)),
    }
    let metadata = std::fs::metadata(path).map_err(StorageError::Io)?;
    #[cfg(unix)]
    use std::os::unix::fs::MetadataExt;
    Ok(Some(EmptyWalStamp {
        modified: metadata.modified().map_err(StorageError::Io)?,
        #[cfg(unix)]
        changed: (metadata.ctime(), metadata.ctime_nsec()),
        length: metadata.len(),
    }))
}

/// A persistent read-only connection observes SQLite commits via data_version,
/// including WAL-only and same-timestamp writes. No read transaction is held
/// between polls. Database replacement reopens the reader and advances revision.
pub(crate) struct CatalogTracker {
    connection: Connection,
    identity: FileIdentity,
    data_version: i64,
    empty_wal: Option<EmptyWalStamp>,
    revision: u64,
    instance: u64,
    missing: bool,
}

impl CatalogTracker {
    pub(crate) fn new(path: &Path) -> Result<Self, StorageError> {
        let identity = file_identity(path)?;
        let connection = open(path, None)?;
        let data_version = connection.query_row("PRAGMA data_version", [], |row| row.get(0))?;
        Ok(Self {
            connection,
            identity,
            data_version,
            empty_wal: empty_wal_stamp(path)?,
            revision: 1,
            instance: 1,
            missing: false,
        })
    }

    pub(crate) fn observe(&mut self, path: &Path) -> Result<u64, StorageError> {
        let identity = file_identity(path)?;
        let replaced = self.missing || identity != self.identity;
        if replaced {
            self.connection = open(path, None)?;
        }
        let version = self
            .connection
            .query_row("PRAGMA data_version", [], |row| row.get(0))?;
        // When SQLite cannot write the WAL index and the WAL has no header,
        // it increments data_version every read to invalidate its page cache.
        // With no frames, any commit since the last empty WAL has reached
        // the main file. Use its metadata until the WAL contains a header again.
        // A commit followed by a TRUNCATE checkpoint can go undetected on file
        // systems with coarse timestamps if the database length stays the same.
        let empty_wal = empty_wal_stamp(path)?;
        let changed = if empty_wal.is_some() || self.empty_wal.is_some() {
            empty_wal != self.empty_wal
        } else {
            version != self.data_version
        };
        if replaced || changed {
            self.revision = self
                .revision
                .checked_add(1)
                .ok_or(StorageError::InvalidRecords)?;
        }
        if replaced {
            self.identity = identity;
            self.instance = self.revision;
            self.missing = false;
        }
        self.data_version = version;
        self.empty_wal = empty_wal;
        Ok(self.revision)
    }

    #[cfg(test)]
    pub(crate) fn release_for_replacement(&mut self) {
        // SQLite on Windows denies delete sharing. Keep the old file identity so
        // observe must detect the replacement before it can query the new database.
        self.connection = Connection::open_in_memory().unwrap();
    }

    pub(crate) fn mark_missing(&mut self) {
        self.missing = true;
    }

    pub(crate) fn instance(&self) -> u64 {
        self.instance
    }

    pub(crate) fn is_instance(&self, path: &Path, instance: u64) -> bool {
        !self.missing
            && self.instance == instance
            && file_identity(path).is_ok_and(|identity| identity == self.identity)
    }
}

/// Use a blocking worker. Each successful result represents one committed snapshot without loading
/// all session rows.
pub(crate) fn discover(
    path: &Path,
    signal: Option<Arc<AtomicBool>>,
) -> Result<Vec<SessionMetadata>, StorageError> {
    discover_with_prompt(path, signal, |tx, generation, id, listed| {
        if listed {
            first_prompt(tx, generation, id)
        } else {
            Ok(None)
        }
    })
}

pub(crate) fn discover_listing(
    path: &Path,
    signal: Arc<AtomicBool>,
    mut on_row: impl FnMut(),
) -> Result<Vec<SessionMetadata>, StorageError> {
    discover_with_prompt(path, Some(signal), |_, _, _, _| {
        on_row();
        Ok(None)
    })
}

pub(crate) fn discover_first_prompts(
    path: &Path,
    signal: Arc<AtomicBool>,
    requested: impl Fn(&str) -> bool,
    mut after_prompt: impl FnMut(),
) -> Result<HashMap<String, Option<String>>, StorageError> {
    let sessions = discover_with_prompt(path, Some(signal), |tx, generation, id, listed| {
        if listed && requested(id) {
            let prompt = match first_prompt(tx, generation, id) {
                Ok(prompt) => prompt,
                Err(error) if invalid_prompt_data(&error) => None,
                Err(error) => return Err(error),
            };
            after_prompt();
            Ok(prompt)
        } else {
            Ok(None)
        }
    })?;
    Ok(sessions
        .into_iter()
        .filter(|session| requested(&session.id))
        .map(|session| (session.id, session.first_prompt))
        .collect())
}

pub(crate) fn discover_typed_prompts(
    path: &Path,
    signal: Arc<AtomicBool>,
    requested: impl Fn(&str) -> bool,
) -> Result<HashMap<String, String>, StorageError> {
    let sessions = discover_with_prompt(path, Some(signal), |tx, generation, id, listed| {
        if !listed || !requested(id) {
            return Ok(None);
        }
        match typed_prompt_text(tx, generation, id, MAX_SNAPSHOT_BYTES) {
            Ok(text) => Ok(Some(text)),
            Err(error) if invalid_prompt_data(&error) => Ok(Some(String::new())),
            Err(error) => Err(error),
        }
    })?;
    Ok(sessions
        .into_iter()
        .filter(|session| session.parent_id.is_none())
        .filter_map(|session| Some((session.id, session.first_prompt?)))
        .collect())
}

pub(super) fn typed_prompt_text(
    tx: &Transaction<'_>,
    generation: Generation,
    id: &str,
    max_bytes: usize,
) -> Result<String, StorageError> {
    let mut text = String::new();
    visit_typed_prompts(
        tx,
        generation,
        id,
        PromptBudget::Search(max_bytes),
        |message, _| {
            crate::domain::prompt::append_prompt(&mut text, message);
        },
    )?;
    Ok(text)
}

enum PromptBudget {
    // Search limits text and separators. Figures count every string read from SQLite.
    Search(usize),
    Figures(usize),
}

fn visit_typed_prompts(
    tx: &Transaction<'_>,
    generation: Generation,
    id: &str,
    budget: PromptBudget,
    mut visit: impl FnMut(&str, Option<i64>),
) -> Result<(), StorageError> {
    use crate::domain::prompt::{append_prompt, bb_message_starter};

    let max_bytes = match budget {
        PromptBudget::Search(limit) | PromptBudget::Figures(limit) => limit,
    };
    let sql = match generation {
        Generation::Legacy => {
            // Keep the indexed predicates outside CASE. SQLite can reorder them,
            // so use lazy CASE evaluation to guard JSON decoding in either join order.
            "SELECT m.id, json_extract(p.data, '$.text'),
                    CASE WHEN json_type(m.data, '$.time.created') = 'integer'
                         THEN json_extract(m.data, '$.time.created') END
             FROM message m JOIN part p ON p.message_id = m.id
             WHERE m.session_id = ?1 AND p.session_id = ?1
               AND CASE
                     WHEN m.session_id = ?1 AND p.session_id = ?1 AND p.message_id = m.id
                     THEN CASE WHEN json_extract(m.data, '$.role') = 'user'
                               THEN json_extract(p.data, '$.type') = 'text'
                                AND json_type(p.data, '$.synthetic') IS NOT 'true'
                                AND json_type(p.data, '$.ignored') IS NOT 'true'
                          END
                   END
             ORDER BY m.time_created, m.id, p.id"
        }
        Generation::Modern => {
            "SELECT id, json_extract(data, '$.text'),
                    CASE WHEN json_type(data, '$.time.created') = 'integer'
                         THEN json_extract(data, '$.time.created') END
             FROM session_message
             WHERE session_id = ?1 AND type = 'user' ORDER BY seq, id"
        }
    };
    let mut query = tx.prepare_cached(sql)?;
    let mut rows = query.query([id])?;
    let mut message_id = String::new();
    let mut message = String::new();
    let mut recorded_at_ms = None;
    let mut bytes = 0;
    let mut finish_message = |message: &str, at| {
        if !message.trim().is_empty() && bb_message_starter(message).is_none() {
            visit(message, at);
        }
    };
    while let Some(row) = rows.next()? {
        let value = row.get_ref(0)?;
        let next_id = value.as_str().map_err(|error| {
            rusqlite::Error::FromSqlConversionFailure(0, value.data_type(), Box::new(error))
        })?;
        if matches!(budget, PromptBudget::Figures(_)) {
            charge(&mut bytes, next_id.len(), max_bytes)?;
        }
        if message_id != next_id {
            finish_message(&message, recorded_at_ms);
            recorded_at_ms = row
                .get_ref(2)?
                .as_i64()
                .ok()
                .filter(|time| time.unsigned_abs() <= MAX_SAFE_JSON_INTEGER);
            message.clear();
            next_id.clone_into(&mut message_id);
        }
        // Check the budget before copying potentially large inline text.
        let value = row.get_ref(1)?;
        let part = value.as_str_or_null().map_err(|error| {
            rusqlite::Error::FromSqlConversionFailure(1, value.data_type(), Box::new(error))
        })?;
        if let Some(part) = part {
            charge(&mut bytes, part.len().saturating_add(1), max_bytes)?;
            append_prompt(&mut message, part);
        }
    }
    finish_message(&message, recorded_at_ms);
    Ok(())
}

fn invalid_prompt_data(error: &StorageError) -> bool {
    match error {
        StorageError::BudgetExceeded
        | StorageError::Database(
            rusqlite::Error::FromSqlConversionFailure(..)
            | rusqlite::Error::InvalidColumnType(..)
            | rusqlite::Error::Utf8Error(..),
        ) => true,
        // SQLite's JSON functions report malformed input as plain SQLITE_ERROR.
        StorageError::Database(rusqlite::Error::SqliteFailure(code, Some(message))) => {
            code.extended_code.get() == rusqlite::ffi::SQLITE_ERROR && message == "malformed JSON"
        }
        _ => false,
    }
}

const LEGACY_FIRST_PROMPT: &str = "SELECT json_extract(p.data, '$.text') FROM part p WHERE p.message_id = (SELECT id FROM message WHERE session_id = ?1 AND json_extract(data, '$.role') = 'user' ORDER BY time_created, id LIMIT 1) AND json_extract(p.data, '$.type') = 'text' ORDER BY p.id";
const MODERN_FIRST_PROMPT: &str = "SELECT json_extract(data, '$.text') FROM session_message WHERE session_id = ?1 AND type = 'user' ORDER BY seq, id LIMIT 1";

fn first_prompt(
    tx: &Transaction<'_>,
    generation: Generation,
    id: &str,
) -> Result<Option<String>, StorageError> {
    use crate::discovery::compact_prompt;

    match generation {
        Generation::Legacy => {
            let mut statement = tx.prepare_cached(LEGACY_FIRST_PROMPT)?;
            let texts = statement
                .query_map([id], |row| row.get::<_, Option<String>>(0))?
                .collect::<Result<Vec<_>, _>>()?;
            Ok(compact_prompt(
                &texts.into_iter().flatten().collect::<Vec<_>>().join(" "),
            ))
        }
        Generation::Modern => {
            let mut statement = tx.prepare_cached(MODERN_FIRST_PROMPT)?;
            let mut rows = statement.query([id])?;
            let Some(row) = rows.next()? else {
                return Ok(None);
            };
            // A single inline prompt can be large. Compact it while borrowing SQLite's text.
            let value = row.get_ref(0)?;
            match value.as_str_or_null() {
                Ok(text) => Ok(text.and_then(compact_prompt)),
                // Use the typed getter to report the original conversion error.
                Err(_) => Ok(row
                    .get::<_, Option<String>>(0)?
                    .as_deref()
                    .and_then(compact_prompt)),
            }
        }
    }
}

/// Match only the requested session, using the same migration and response rules as discovery.
pub(crate) fn has_main_session(path: &Path, id: &str) -> Result<bool, StorageError> {
    let mut connection = open_database(path, None, true)?;
    let tx = connection.transaction()?;
    let layout = validate_layout(&tx)?;
    let mut statement = tx.prepare(&format!(
        "SELECT *, {} AS responded FROM ({}) AS s WHERE s.id = ?1",
        has_responses(layout),
        sessions_query(layout, SessionSelection::ById)
    ))?;
    let mut rows = statement.query([id])?;
    let Some(row) = rows.next()? else {
        return Ok(false);
    };
    let session = metadata(row)?;
    let listed = row.get::<_, bool>(10)? && session.parent_id.is_none();
    if session.id != id || rows.next()?.is_some() {
        return Err(StorageError::InvalidRecords);
    }
    Ok(listed)
}

fn discover_with_prompt(
    path: &Path,
    signal: Option<Arc<AtomicBool>>,
    mut first_prompt: impl FnMut(
        &Transaction<'_>,
        Generation,
        &str,
        bool,
    ) -> Result<Option<String>, StorageError>,
) -> Result<Vec<SessionMetadata>, StorageError> {
    let mut connection = open(path, signal.clone())?;
    let tx = connection.transaction()?;
    let layout = validate_layout(&tx)?;
    let mut statement = tx.prepare(&format!(
        "SELECT *, {1} AS responded FROM ({0}) AS s ORDER BY time_updated DESC, id",
        sessions_query(layout, SessionSelection::All),
        has_responses(layout)
    ))?;
    let mut rows = statement.query([])?;
    let mut sessions = Vec::new();
    let mut ids = HashSet::new();
    let mut bytes = 0;
    while let Some(row) = rows.next()? {
        cancelled(signal.as_deref())?;
        if ids.len() >= MAX_SESSIONS {
            return Err(StorageError::BudgetExceeded);
        }
        let mut session = metadata(row)?;
        let listed = row.get::<_, bool>(10)?;
        session.first_prompt = first_prompt(&tx, generation(row)?, &session.id, listed)?;
        if !ids.insert(session.id.clone()) {
            return Err(StorageError::InvalidRecords);
        }
        for index in [0, 1, 2, 3, 4, 8] {
            charge(
                &mut bytes,
                row.get_ref(index)?
                    .as_bytes_or_null()
                    .map_err(|_| StorageError::InvalidRecords)?
                    .map_or(0, <[u8]>::len),
                MAX_SNAPSHOT_BYTES,
            )?;
        }
        if listed {
            sessions.push(session);
        }
    }
    Ok(sessions)
}

type Figures = (Vec<NormalizedModelCall>, Option<i64>);
type PromptTimes = Result<Vec<Option<i64>>, StorageError>;

pub(crate) struct FiguresRead {
    pub calls: Vec<NormalizedModelCall>,
    pub activity: Option<i64>,
    pub prompts: PromptTimes,
    /// Ordinary figures reject this revision. Only statistics can use the calls.
    pub recovered_user_time: bool,
}

pub(crate) fn load_figures(path: &Path, native_id: &str) -> Result<Figures, StorageError> {
    load_figures_with_selection(
        path,
        native_id,
        SessionSelection::ById,
        false,
        MAX_SNAPSHOT_BYTES,
    )
    .map(|read| (read.calls, read.activity))
}

/// A prompt extraction failure does not invalidate successfully read calls.
pub(crate) fn load_figures_with_prompt_times(
    path: &Path,
    native_id: &str,
) -> Result<FiguresRead, StorageError> {
    load_figures_with_selection(
        path,
        native_id,
        SessionSelection::ById,
        true,
        MAX_SNAPSHOT_BYTES,
    )
}

#[cfg(test)]
pub(super) fn load_figures_with_budget(
    path: &Path,
    native_id: &str,
    max_bytes: usize,
) -> Result<(Figures, PromptTimes), StorageError> {
    load_figures_with_selection(path, native_id, SessionSelection::ById, true, max_bytes)
        .map(|read| ((read.calls, read.activity), read.prompts))
}

fn load_figures_with_selection(
    path: &Path,
    native_id: &str,
    selection: SessionSelection,
    include_prompts: bool,
    max_bytes: usize,
) -> Result<FiguresRead, StorageError> {
    let limits = (MAX_ROWS, max_bytes);
    let mut connection = open(path, None)?;
    let tx = connection.transaction()?;
    let mut bytes = 0;
    let (session, generation, mixed) =
        select_session(&tx, native_id, selection, None, &mut bytes, max_bytes)?;
    let child = session.parent_id.is_some();
    let read_prompts = |figure_bytes| {
        let mut times = Vec::new();
        if include_prompts && !child {
            visit_typed_prompts(
                &tx,
                generation,
                native_id,
                PromptBudget::Figures(max_bytes - figure_bytes),
                |_, at| times.push(at),
            )?;
        }
        Ok(times)
    };
    let mut recovered_user_time = false;
    let mut replay = replay::State::new(session, generation, mixed, false)
        .map_err(|_| StorageError::InvalidRecords)?;
    let prompts = if generation == Generation::Modern {
        let (mut steps, step_count) = if mixed {
            modern::legacy_step_tokens(&tx, native_id, None, limits, None, &mut bytes)?
        } else {
            (HashMap::new(), 0)
        };
        modern::read_messages(
            &tx,
            native_id,
            None,
            (MAX_ROWS - step_count, max_bytes),
            None,
            &mut bytes,
            |mut message| {
                modern::attach_step_tokens(&mut message, &mut steps);
                if include_prompts && message.native_kind.as_deref() == Some("user") {
                    recovered_user_time |= omit_invalid_prompt_time(&mut message.data);
                }
                replay
                    .modern_message(&message)
                    .map_err(|_| StorageError::InvalidRecords)
            },
        )?;
        read_prompts(bytes)
    } else {
        let messages = legacy_messages(&tx, native_id, None, limits, None, &mut bytes)?;
        let prompts = read_prompts(bytes);
        drop(tx);
        replay
            .legacy_messages(&messages)
            .map_err(|_| StorageError::InvalidRecords)?;
        prompts
    };
    let (calls, activity) = replay.into_figures();
    Ok(FiguresRead {
        calls,
        activity,
        prompts,
        recovered_user_time,
    })
}

// Modern replay validates all native times. Only the opt-in figures read treats
// an invalid user creation time as missing. Keep other fields for validation.
fn omit_invalid_prompt_time(data: &mut Value) -> bool {
    let Some(time) = data.get_mut("time") else {
        return false;
    };
    let Some(fields) = time.as_object_mut() else {
        *time = Value::Object(Default::default());
        return true;
    };
    replay::instant(fields.get("created")).is_none() && fields.remove("created").is_some()
}

pub(crate) fn load_session(
    path: &Path,
    native_id: &str,
    signal: Option<Arc<AtomicBool>>,
) -> Result<SessionSnapshot, StorageError> {
    load_with_limits(path, native_id, signal, MAX_ROWS, MAX_SNAPSHOT_BYTES)
}

fn load_with_limits(
    path: &Path,
    native_id: &str,
    signal: Option<Arc<AtomicBool>>,
    max_rows: usize,
    max_bytes: usize,
) -> Result<SessionSnapshot, StorageError> {
    load_snapshot(path, native_id, signal, max_rows, max_bytes, false)
}

pub(crate) fn load_lazy_session(
    path: &Path,
    native_id: &str,
) -> Result<SessionSnapshot, StorageError> {
    load_snapshot(path, native_id, None, MAX_ROWS, MAX_SNAPSHOT_BYTES, true)
}

fn load_snapshot(
    path: &Path,
    native_id: &str,
    signal: Option<Arc<AtomicBool>>,
    max_rows: usize,
    max_bytes: usize,
    lazy: bool,
) -> Result<SessionSnapshot, StorageError> {
    let limits = (max_rows, max_bytes);
    let mut connection = open_database(path, signal.clone(), lazy)?;
    let tx = connection.transaction()?;
    let mut hasher = blake3::Hasher::new_derive_key("Highwater OpenCode snapshot v1");
    let mut bytes = 0;
    let (session, generation, mixed) = select_session(
        &tx,
        native_id,
        SessionSelection::ById,
        Some(&mut hasher),
        &mut bytes,
        max_bytes,
    )?;
    let mut messages = Vec::new();
    if generation == Generation::Modern {
        modern::read_messages(
            &tx,
            native_id,
            signal.as_deref(),
            limits,
            Some(&mut hasher),
            &mut bytes,
            |message| {
                messages.push(message);
                Ok(())
            },
        )?;
        if mixed {
            let (mut steps, _) = modern::legacy_step_tokens(
                &tx,
                native_id,
                signal.as_deref(),
                (max_rows - messages.len(), max_bytes),
                Some(&mut hasher),
                &mut bytes,
            )?;
            for message in &mut messages {
                modern::attach_step_tokens(message, &mut steps);
            }
        }
    } else {
        messages = legacy_messages(
            &tx,
            native_id,
            signal.as_deref(),
            limits,
            Some(&mut hasher),
            &mut bytes,
        )?;
    }
    Ok(SessionSnapshot {
        metadata: session,
        generation,
        mixed_layout: mixed,
        messages,
        revision: hasher.finalize(),
        source_bytes: bytes,
    })
}

fn select_session(
    tx: &Transaction<'_>,
    native_id: &str,
    selection: SessionSelection,
    mut hasher: Option<&mut blake3::Hasher>,
    bytes: &mut usize,
    max_bytes: usize,
) -> Result<(SessionMetadata, Generation, bool), StorageError> {
    let layout = validate_layout(tx)?;
    let mixed = matches!(layout, Layout::Mixed);
    if let Some(hasher) = &mut hasher {
        // Layout contributes qualifications even if the selected rows haven't changed.
        field(hasher, if mixed { b"mixed" } else { b"single" });
    }
    let mut statement = tx.prepare(&format!(
        "SELECT * FROM ({}) WHERE id = ?1",
        sessions_query(layout, selection)
    ))?;
    let mut rows = statement.query([native_id])?;
    let row = rows.next()?.ok_or(StorageError::NotFound)?;
    let session = metadata(row)?;
    let generation = generation(row)?;
    if let Some(hasher) = &mut hasher {
        field(
            hasher,
            match generation {
                Generation::Legacy => b"legacy",
                Generation::Modern => b"modern",
            },
        );
    }
    for index in [0, 1, 2, 3, 4, 8] {
        let value = row
            .get_ref(index)?
            .as_str_or_null()
            .map_err(|_| StorageError::InvalidRecords)?;
        if let Some(hasher) = &mut hasher {
            optional_field(hasher, value);
        }
        charge(bytes, value.map_or(0, str::len), max_bytes)?;
    }
    if let Some(hasher) = &mut hasher {
        for instant in [
            Some(session.created_at_ms),
            Some(session.updated_at_ms),
            session.archived_at_ms,
        ] {
            optional_field(hasher, instant.map(|value| value.to_string()).as_deref());
        }
    }
    if rows.next()?.is_some() {
        return Err(StorageError::InvalidRecords);
    }
    Ok((session, generation, mixed))
}

fn legacy_messages(
    tx: &Transaction<'_>,
    native_id: &str,
    signal: Option<&AtomicBool>,
    limits: (usize, usize),
    mut hasher: Option<&mut blake3::Hasher>,
    bytes: &mut usize,
) -> Result<Vec<MessageRecord>, StorageError> {
    let (max_rows, max_bytes) = limits;
    let mut messages = Vec::new();
    let mut positions = HashMap::new();
    let mut statement = tx.prepare("SELECT id, time_created, time_updated, data FROM message WHERE session_id = ?1 ORDER BY time_created, id")?;
    let mut rows = statement.query([native_id])?;
    while let Some(row) = rows.next()? {
        cancelled(signal)?;
        if messages.len() >= max_rows {
            return Err(StorageError::BudgetExceeded);
        }
        let id: String = row.get(0)?;
        let created_at_ms = row.get(1)?;
        let updated_at_ms = row.get(2)?;
        let raw = raw_text(row, 3)?;
        charge(bytes, id.len(), max_bytes)?;
        charge(bytes, raw.len(), max_bytes)?;
        safe_instant(created_at_ms)?;
        safe_instant(updated_at_ms)?;
        if id.is_empty() || positions.insert(id.clone(), messages.len()).is_some() {
            return Err(StorageError::InvalidRecords);
        }
        if let Some(hasher) = hasher.as_deref_mut() {
            hasher.update(b"message\0");
            for value in [
                id.as_bytes(),
                &created_at_ms.to_le_bytes(),
                &updated_at_ms.to_le_bytes(),
                raw.as_bytes(),
            ] {
                field(hasher, value);
            }
        }
        messages.push(MessageRecord {
            id,
            native_kind: None,
            sequence: None,
            created_at_ms,
            updated_at_ms,
            data: object(raw)?,
            legacy_step_tokens: None,
            parts: Vec::new(),
        });
    }
    // Include parts claiming this session OR referring to one of its messages.
    // This detects both orphan parts and cross-session relationship mismatches.
    // Sort the keys before fetching the JSON, so the sort never holds tool output.
    let mut statement = tx.prepare(
        "SELECT id, message_id, session_id, time_created, time_updated,
                (SELECT p.data FROM part p WHERE p.id = ordered.id AND p.session_id = ordered.session_id)
         FROM (SELECT p.id, p.message_id, p.session_id, p.time_created, p.time_updated
               FROM part p WHERE p.session_id = ?1 OR p.message_id IN
                   (SELECT id FROM message WHERE session_id = ?1)
               ORDER BY p.id LIMIT -1 OFFSET 0) ordered",
    )?;
    let mut rows = statement.query([native_id])?;
    let mut ids = HashSet::new();
    let mut row_count = messages.len();
    while let Some(row) = rows.next()? {
        cancelled(signal)?;
        charge(&mut row_count, 1, max_rows)?;
        let id: String = row.get(0)?;
        let message_id: String = row.get(1)?;
        let session_id: String = row.get(2)?;
        let created_at_ms = row.get(3)?;
        let updated_at_ms = row.get(4)?;
        let raw = raw_text(row, 5)?;
        for value in [id.as_str(), &message_id, &session_id, raw] {
            charge(bytes, value.len(), max_bytes)?;
        }
        safe_instant(created_at_ms)?;
        safe_instant(updated_at_ms)?;
        if id.is_empty() || !ids.insert(id.clone()) || session_id != native_id {
            return Err(StorageError::InvalidRecords);
        }
        let position = *positions
            .get(&message_id)
            .ok_or(StorageError::InvalidRecords)?;
        if let Some(hasher) = hasher.as_deref_mut() {
            hasher.update(b"part\0");
            for value in [
                id.as_bytes(),
                message_id.as_bytes(),
                session_id.as_bytes(),
                &created_at_ms.to_le_bytes(),
                &updated_at_ms.to_le_bytes(),
                raw.as_bytes(),
            ] {
                field(hasher, value);
            }
        }
        let mut data = object(raw)?;
        if hasher.is_none() {
            replay::discard_legacy_part_payload(&mut data);
        }
        messages[position].parts.push(PartRecord {
            id,
            created_at_ms,
            updated_at_ms,
            data,
        });
    }
    Ok(messages)
}

fn raw_text<'a>(row: &'a rusqlite::Row<'_>, index: usize) -> Result<&'a str, StorageError> {
    row.get_ref(index)?
        .as_str()
        .map_err(|_| StorageError::InvalidRecords)
}

#[cfg(test)]
pub(super) fn load_with_budget(
    path: &Path,
    native_id: &str,
    rows: usize,
    bytes: usize,
) -> Result<SessionSnapshot, StorageError> {
    load_with_limits(path, native_id, None, rows, bytes)
}
