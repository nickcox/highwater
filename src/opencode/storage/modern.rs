//! Lossless allowlisted v2 rows, ordered by native sequence, in the caller's
//! read transaction. Inline content remains JSON until logical replay.
use super::{
    cancelled, charge, field, object, raw_text, safe_instant, MessageRecord, StorageError,
};
use rusqlite::Transaction;
use serde::Deserialize;
use serde_json::{value::RawValue, Value};
use std::{
    collections::{HashMap, HashSet},
    sync::atomic::AtomicBool,
};

pub(super) fn read_messages(
    tx: &Transaction<'_>,
    native_id: &str,
    signal: Option<&AtomicBool>,
    limits: (usize, usize),
    mut hasher: Option<&mut blake3::Hasher>,
    bytes: &mut usize,
    mut visit: impl FnMut(MessageRecord) -> Result<(), StorageError>,
) -> Result<(), StorageError> {
    let (max_rows, max_bytes) = limits;
    let mut statement = tx.prepare("SELECT id, type, seq, time_created, time_updated, data FROM session_message WHERE session_id = ?1 ORDER BY seq, id")?;
    let mut rows = statement.query([native_id])?;
    let mut row_count = 0;
    let mut ids = HashSet::new();
    let mut previous = None;
    while let Some(row) = rows.next()? {
        cancelled(signal)?;
        charge(&mut row_count, 1, max_rows)?;
        let id: String = row.get(0)?;
        let kind: String = row.get(1)?;
        let seq: i64 = row.get(2)?;
        let created_at_ms: i64 = row.get(3)?;
        let updated_at_ms: i64 = row.get(4)?;
        let raw = raw_text(row, 5)?;
        for value in [id.as_str(), &kind, raw] {
            charge(bytes, value.len(), max_bytes)?;
        }
        safe_instant(seq)?;
        safe_instant(created_at_ms)?;
        safe_instant(updated_at_ms)?;
        // Gaps are legal (fork/revert), but repeated or negative sequence is not.
        if id.is_empty()
            || kind.is_empty()
            || !ids.insert(id.clone())
            || seq < 0
            || previous.is_some_and(|previous| seq <= previous)
        {
            return Err(StorageError::InvalidRecords);
        }
        previous = Some(seq);
        if let Some(hasher) = hasher.as_deref_mut() {
            hasher.update(b"session_message\0");
            for value in [
                id.as_bytes(),
                kind.as_bytes(),
                &seq.to_le_bytes(),
                &created_at_ms.to_le_bytes(),
                &updated_at_ms.to_le_bytes(),
                raw.as_bytes(),
            ] {
                field(hasher, value);
            }
        }
        let data = if hasher.is_none() {
            figures_object(&kind, raw)?
        } else {
            object(raw)?
        };
        visit(MessageRecord {
            id,
            native_kind: Some(kind),
            sequence: Some(seq),
            created_at_ms,
            updated_at_ms,
            data,
            legacy_step_tokens: None,
            parts: Vec::new(),
        })?;
    }
    Ok(())
}

fn figures_object(kind: &str, raw: &str) -> Result<Value, StorageError> {
    #[derive(Deserialize)]
    struct TextField<'a> {
        #[serde(borrow)]
        text: &'a RawValue,
    }
    const LARGE: usize = 64 * 1024;
    // Without context, replay only checks that these records' text is a string.
    if raw.len() >= LARGE && matches!(kind, "user" | "synthetic" | "skill" | "system") {
        if let Ok(TextField { text }) = serde_json::from_str(raw) {
            let text = text.get();
            // RawValue validates JSON syntax without decoding strings. Leave possible
            // surrogate escapes to the full parser so invalid Unicode is still rejected.
            if text.len() >= LARGE
                && text.starts_with('"')
                && !text.contains("\\uD")
                && !text.contains("\\ud")
            {
                let start = text.as_ptr() as usize - raw.as_ptr() as usize;
                let mut compact = String::with_capacity(raw.len() - text.len() + 2);
                compact.push_str(&raw[..start]);
                compact.push_str("\"\"");
                compact.push_str(&raw[start + text.len()..]);
                return object(&compact);
            }
        }
    }
    object(raw)
}

/// Adds each modern record's legacy step-finish token counters, when the record
/// has exactly one such step. OpenCode writes both layouts for the same message
/// ID; the legacy step keeps the provider total the modern record lacks. Only the
/// `tokens` object is read, so large tool parts are never loaded.
pub(super) fn legacy_step_tokens(
    tx: &Transaction<'_>,
    native_id: &str,
    signal: Option<&AtomicBool>,
    limits: (usize, usize),
    mut hasher: Option<&mut blake3::Hasher>,
    bytes: &mut usize,
) -> Result<(StepTokens, usize), StorageError> {
    let (max_rows, max_bytes) = limits;
    // Skip large payloads before parsing JSON: step-finish records are small.
    let mut statement = tx.prepare(
        "SELECT p.id, p.message_id, json_extract(p.data, '$.tokens') FROM part p \
         WHERE p.session_id = ?1 AND octet_length(p.data) < 65536 AND json_extract(p.data, '$.type') = 'step-finish' \
         ORDER BY p.id",
    )?;
    let mut rows = statement.query([native_id])?;
    let mut steps = StepTokens::new();
    let mut row_count = 0;
    while let Some(row) = rows.next()? {
        cancelled(signal)?;
        charge(&mut row_count, 1, max_rows)?;
        let id: String = row.get(0)?;
        let message_id: String = row.get(1)?;
        let tokens: Option<String> = row.get(2)?;
        for value in [&id, &message_id] {
            charge(bytes, value.len(), max_bytes)?;
        }
        charge(bytes, tokens.as_ref().map_or(0, String::len), max_bytes)?;
        if let Some(hasher) = hasher.as_deref_mut() {
            hasher.update(b"legacy_step_tokens\0");
            for value in [id.as_bytes(), message_id.as_bytes()] {
                field(hasher, value);
            }
            field(hasher, tokens.as_deref().unwrap_or("").as_bytes());
        }
        // A message with more than one step has no single counterpart.
        steps
            .entry(message_id)
            .and_modify(|existing| *existing = None)
            .or_insert(tokens);
    }
    Ok((steps, row_count))
}

pub(super) type StepTokens = HashMap<String, Option<String>>;

pub(super) fn attach_step_tokens(message: &mut MessageRecord, steps: &mut StepTokens) {
    message.legacy_step_tokens = steps
        .remove(&message.id)
        .flatten()
        .and_then(|tokens| serde_json::from_str::<Value>(&tokens).ok())
        .filter(Value::is_object);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn figures_decode_only_the_large_text_they_need() {
        let padding = "x".repeat(65_536);
        let large = serde_json::json!({"text": padding}).to_string();
        for kind in ["user", "synthetic", "skill", "system"] {
            assert_eq!(figures_object(kind, &large).unwrap()["text"], "");
        }
        assert_eq!(
            figures_object("assistant", &large).unwrap(),
            object(&large).unwrap()
        );
        let surrogate = format!(r#"{{"text":"{padding}\uD83D\uDE80"}}"#);
        let non_string = serde_json::json!({"text": [padding]}).to_string();
        for raw in [&surrogate, &non_string] {
            assert_eq!(figures_object("system", raw).unwrap(), object(raw).unwrap());
        }
    }
}
