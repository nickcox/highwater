//! The figures worker writes the index. HTTP requests only read it.

use super::{
    session_cache::{CachePaths, Identity},
    totals::{distinct_sessions, TotalKey},
    SessionFile,
};
use crate::source::SessionLocator;
use rusqlite::{params, Connection, Transaction};
use serde::Serialize;
use std::{
    collections::HashMap,
    path::Path,
    sync::{Arc, RwLock},
};
use tokio::sync::Mutex;

// Bump when the rules for extracting typed text change.
pub(super) const RULES_VERSION: u32 = 4;
// One transaction, so a reader never sees `prompt_entries` without `prompts`.
pub(super) const SCHEMA: &str = "
    BEGIN;
    CREATE TABLE IF NOT EXISTS prompt_entries (
        rowid INTEGER PRIMARY KEY,
        reference TEXT NOT NULL,
        source TEXT NOT NULL,
        identity BLOB,
        prompts_version INTEGER NOT NULL,
        UNIQUE (source, reference)
    ) STRICT;
    CREATE VIRTUAL TABLE IF NOT EXISTS prompts USING fts5(
        reference UNINDEXED, text, tokenize = 'unicode61 remove_diacritics 2'
    );
    COMMIT;
";

#[derive(Clone, Default)]
pub(super) enum Backend {
    #[default]
    Pending,
    Unavailable,
    Disk(Arc<CachePaths>),
    Memory(Arc<Mutex<Connection>>),
}

pub(super) type Index = Arc<RwLock<Backend>>;
// OpenCode entries are scoped to their database. Files share a source key,
// so a reference alone cannot establish which copy supplied a stored prompt.
pub(super) type CurrentSessions<'a> = HashMap<String, HashMap<&'a str, Option<Identity>>>;

pub(super) fn file_indices(sessions: &[SessionFile]) -> impl Iterator<Item = usize> + '_ {
    let files = sessions
        .iter()
        .enumerate()
        .filter(|(_, s)| matches!(s.locator, SessionLocator::File(_)));
    distinct_sessions(files).filter_map(|(i, conflict)| (!conflict).then_some(i))
}

pub(super) fn current_sessions(sessions: &[SessionFile]) -> CurrentSessions<'_> {
    let mut databases: HashMap<&Path, HashMap<&str, Option<Identity>>> = HashMap::new();
    for session in sessions.iter().filter(|session| eligible(session)) {
        if let SessionLocator::OpenCode { database, .. } = &session.locator {
            databases
                .entry(database)
                .or_default()
                .insert(&session.id, None);
        }
    }
    let mut current: CurrentSessions = databases
        .into_iter()
        .map(|(path, refs)| (database_key(path), refs))
        .collect();
    let files = file_indices(sessions)
        .filter_map(|i| {
            let session = &sessions[i];
            let identity = TotalKey::of(session)?.prompt_identity()?;
            Some((session.id.as_str(), Some(identity)))
        })
        .collect();
    current.insert(String::new(), files);
    current
}

pub(super) fn database_key(database: &Path) -> String {
    blake3::hash(database.as_os_str().as_encoded_bytes())
        .to_hex()
        .to_string()
}

pub(super) fn eligible(session: &SessionFile) -> bool {
    !matches!(session.locator, SessionLocator::OpenCode { .. })
        || session.parent_reference.is_none()
}

pub(super) fn strip_markers(text: &mut String) {
    text.retain(|character| !matches!(character, '\u{e000}' | '\u{e001}'));
}

pub(super) fn store(
    tx: &Transaction<'_>,
    reference: &str,
    source: &str,
    identity: &[u8; 32],
    text: &str,
) -> rusqlite::Result<()> {
    let rowid: i64 = tx
        .prepare_cached(
            "INSERT INTO prompt_entries (reference, source, identity, prompts_version)
         VALUES (?1, ?2, ?3, ?4)
         ON CONFLICT(source, reference) DO UPDATE SET identity = excluded.identity,
           prompts_version = excluded.prompts_version
         RETURNING rowid",
        )?
        .query_row(params![reference, source, identity, RULES_VERSION], |row| {
            row.get(0)
        })?;
    tx.prepare_cached("DELETE FROM prompts WHERE rowid = ?1")?
        .execute([rowid])?;
    tx.prepare_cached("INSERT INTO prompts (rowid, reference, text) VALUES (?1, ?2, ?3)")?
        .execute(params![rowid, reference, text])?;
    Ok(())
}

pub(super) fn remove(tx: &Transaction<'_>, rowid: i64) -> rusqlite::Result<()> {
    tx.prepare_cached("DELETE FROM prompts WHERE rowid = ?1")?
        .execute([rowid])?;
    tx.prepare_cached("DELETE FROM prompt_entries WHERE rowid = ?1")?
        .execute([rowid])?;
    Ok(())
}

#[derive(Default, Serialize)]
pub(super) struct SearchResponse {
    pub(super) indexed: usize,
    pub(super) total: usize,
    pub(super) results: Vec<SearchResult>,
    pub(super) truncated: bool,
}

#[derive(Serialize)]
pub(super) struct SearchResult {
    pub(super) id: String,
    score: f64,
    pub(super) snippet: String,
}

pub(super) fn expression(query: &str) -> Option<String> {
    if query.trim().is_empty() || query.chars().take(1001).count() > 1000 {
        return None;
    }
    // FTS5 treats NUL as end of input. Treat it as a word boundary instead.
    let words: Vec<_> = query
        .split(|character: char| character.is_whitespace() || character == '\0')
        .filter(|word| !word.is_empty())
        .take(65)
        .collect();
    if words.len() > 64 {
        return None;
    }
    if words.is_empty() {
        return Some("\"\"".into());
    }
    let mut quoted = words
        .into_iter()
        .map(|word| format!("\"{}\"", word.replace('"', "\"\"")))
        .collect::<Vec<_>>()
        .join(" ");
    quoted.push('*');
    Some(quoted)
}

pub(super) fn search(
    index: &Index,
    sessions: &[SessionFile],
    expression: &str,
) -> rusqlite::Result<Option<SearchResponse>> {
    let backend = index.read().expect("prompt index backend").clone();
    let current = current_sessions(sessions);
    let mut response = SearchResponse {
        total: current.values().map(HashMap::len).sum(),
        ..SearchResponse::default()
    };
    let mut read = |db: &mut Connection| -> rusqlite::Result<()> {
        let tx = db.transaction()?;
        let has_index = tx.query_row(
            "SELECT EXISTS(SELECT 1 FROM sqlite_schema WHERE name = 'prompt_entries')",
            [],
            |row| row.get::<_, bool>(0),
        )?;
        if has_index {
            read_matches(&tx, &current, expression, &mut response)?;
        }
        Ok(())
    };
    match backend {
        Backend::Disk(paths) => {
            if let Some(result) = paths
                .read_only(read)
                .map_err(|_| rusqlite::Error::InvalidQuery)?
            {
                result?;
            }
        }
        Backend::Memory(db) => read(&mut db.blocking_lock())?,
        Backend::Pending => {}
        Backend::Unavailable => return Ok(None),
    }
    Ok(Some(response))
}

fn read_matches(
    tx: &Transaction<'_>,
    current: &CurrentSessions<'_>,
    expression: &str,
    response: &mut SearchResponse,
) -> rusqlite::Result<()> {
    let mut indexed = tx.prepare(
        "SELECT source, reference, identity FROM prompt_entries WHERE prompts_version = ?1",
    )?;
    let mut rows = indexed.query([RULES_VERSION])?;
    while let Some(row) = rows.next()? {
        if is_current(row, current)? {
            response.indexed += 1;
        }
    }

    // Home can request indexing progress without searching prompt text.
    if expression.is_empty() {
        return Ok(());
    }
    let mut matches = tx.prepare(
        "SELECT source, prompts.reference, identity, rank, snippet(prompts, 1, '', '', '…', 14)
         FROM prompts JOIN prompt_entries ON prompt_entries.rowid = prompts.rowid
         WHERE prompts MATCH ?1 AND prompts_version = ?2 ORDER BY rank",
    )?;
    let mut rows = matches.query(params![expression, RULES_VERSION])?;
    while let Some(row) = rows.next()? {
        if is_current(row, current)? {
            if response.results.len() == 200 {
                response.truncated = true;
                break;
            }
            response.results.push(SearchResult {
                id: row.get(1)?,
                score: row.get(3)?,
                snippet: row.get(4)?,
            });
        }
    }
    Ok(())
}

fn is_current(row: &rusqlite::Row<'_>, current: &CurrentSessions<'_>) -> rusqlite::Result<bool> {
    let (Ok(source), Ok(reference)) = (row.get_ref(0)?.as_str(), row.get_ref(1)?.as_str()) else {
        return Ok(false);
    };
    Ok(
        match current.get(source).and_then(|refs| refs.get(reference)) {
            None => false,
            Some(None) => true,
            Some(Some(identity)) => row.get_ref(2)?.as_blob().ok() == Some(identity.as_slice()),
        },
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn truncation_requires_an_additional_current_match() {
        let mut db = Connection::open_in_memory().unwrap();
        db.execute_batch(SCHEMA).unwrap();
        let references: Vec<_> = (0..201).map(|id| id.to_string()).collect();
        let tx = db.transaction().unwrap();
        for reference in &references {
            store(&tx, reference, "", &[0; 32], "orchard").unwrap();
        }
        for count in [199, 200, 201] {
            let current = HashMap::from([(
                String::new(),
                references[..count]
                    .iter()
                    .map(|id| (id.as_str(), Some([0; 32])))
                    .collect(),
            )]);
            let mut response = SearchResponse::default();
            read_matches(&tx, &current, "orchard", &mut response).unwrap();
            assert_eq!(response.results.len(), count.min(200));
            assert_eq!(response.indexed, count);
            assert_eq!(response.truncated, count > 200);
        }
    }
}
