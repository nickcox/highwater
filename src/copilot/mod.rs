//! See docs/sources/copilot.md for the Copilot app and CLI formats.

pub(crate) mod discovery;
mod reconstruct;

#[cfg(test)]
mod tests;

use crate::domain::{
    prompt::{PromptExclusion, PromptRecord},
    SourceError,
};
use crate::source::LoadedSession;
use serde_json::Value;
use std::path::Path;

fn prompt_record(data: &Value, at: Option<i64>) -> PromptRecord {
    let source = data["source"].as_str().unwrap_or_default();
    if data["isAutopilotContinuation"].as_bool() == Some(true)
        || source.starts_with("skill-")
        || source.starts_with("agent-")
    {
        PromptRecord::Excluded(PromptExclusion::Harness)
    } else {
        PromptRecord::message(data["content"].as_str().unwrap_or_default(), at)
    }
}

pub(crate) fn load(
    path: &Path,
    reader: impl std::io::BufRead,
    track_context: bool,
) -> Result<LoadedSession, SourceError> {
    let folder = path.parent().unwrap_or(path);
    let workspace = discovery::read_workspace(folder);
    // The folder is named after the session ID, for a session whose first line is unfinished.
    let fallback = folder
        .file_name()
        .map(|name| name.to_string_lossy().into_owned())
        .unwrap_or_default();
    let mut loaded = reconstruct::replay(reader, &fallback, track_context)?;
    loaded.normalized.title = workspace.name;
    if loaded.normalized.working_directory.is_none() {
        loaded.normalized.working_directory = workspace.cwd;
    }
    Ok(loaded)
}
