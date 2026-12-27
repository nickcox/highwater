//! See docs/sources/claude-code.md for the transcript format.

mod branch;
pub(crate) mod discovery;
mod prompt;
pub(crate) mod reconstruct;
mod records;

#[cfg(test)]
mod tests;

use crate::{
    domain::{Limitation, SourceError},
    source::{LoadStats, LoadedSession},
};
use serde_json::Value;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub(crate) enum FileKind {
    Main,
    Subagent,
}

pub(crate) fn load(
    reader: impl std::io::BufRead,
    kind: FileKind,
    track_context: bool,
) -> Result<LoadedSession, SourceError> {
    let records = records::parse(reader)?;
    let branch = branch::select(&records)?;
    let text = |key: &str| {
        records
            .iter()
            .find_map(|record| record.value.get(key).and_then(Value::as_str))
            .filter(|text| !text.is_empty())
    };
    let session_id = text("sessionId").ok_or(SourceError::RequiredField { field: "sessionId" })?;
    // A subagent's records carry its parent's session ID.
    let id = match (kind, text("agentId")) {
        (FileKind::Subagent, Some(agent_id)) => format!("{session_id}:{agent_id}"),
        _ => session_id.to_owned(),
    };
    let mut reconstruction =
        reconstruct::reconstruct(&records, &branch.indexes, id, track_context)?;
    if branch.repaired_compaction_link {
        reconstruction
            .limitations
            .insert(Limitation::RepairedCompactionLink);
    }
    let mut source_order = branch.indexes;
    let selected_records = source_order.len();
    source_order.sort_unstable();
    let mut prompt_reader = prompt::Reader::new(kind == FileKind::Subagent);
    let prompts = &mut reconstruction.session.prompt_records;
    for index in source_order {
        prompt_reader.read(&records[index].value, |prompt| prompts.push(prompt));
    }
    prompt_reader.finish(|prompt| prompts.push(prompt));
    Ok(LoadedSession {
        normalized: reconstruction.session,
        limitations: reconstruction.limitations,
        stats: LoadStats {
            records: records.len(),
            selected_records,
        },
    })
}
