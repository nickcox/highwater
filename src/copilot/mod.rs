//! See docs/sources/copilot.md for the Copilot app and CLI formats.

pub(crate) mod discovery;
mod reconstruct;

pub(crate) use reconstruct::Reconstruction as Loaded;

#[cfg(test)]
mod tests;

use crate::domain::{
    prompt::{PromptExclusion, PromptRecord},
    SourceError,
};
use crate::source::read_text;
use serde_json::Value;
use std::{fs, path::Path};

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

/// Run this synchronous reader on a bounded blocking worker. Titles come from `workspace.yaml`
/// beside `events.jsonl`.
#[cfg(test)]
pub(crate) fn load(path: &Path) -> Result<Loaded, SourceError> {
    load_path(path, true)
}

/// As `load`, but reads the session file's `length` bytes from `input`.
pub(crate) fn load_from(
    path: &Path,
    input: &mut dyn std::io::BufRead,
    length: u64,
) -> Result<Loaded, SourceError> {
    let text = read_text(input, length).map_err(SourceError::Io)?;
    load_text(path, &text, true)
}

pub(crate) fn load_for_figures(path: &Path) -> Result<Loaded, SourceError> {
    load_path(path, false)
}

fn load_path(path: &Path, track_context: bool) -> Result<Loaded, SourceError> {
    let text = fs::File::open(path)
        .and_then(|file| read_text(file, 0))
        .map_err(SourceError::Io)?;
    load_text(path, &text, track_context)
}

pub(crate) fn load_text(
    path: &Path,
    text: &str,
    track_context: bool,
) -> Result<Loaded, SourceError> {
    let folder = path.parent().unwrap_or(path);
    let workspace = discovery::read_workspace(folder);
    // The folder is named after the session ID, for a session whose first line is unfinished.
    let fallback = folder
        .file_name()
        .map(|name| name.to_string_lossy().into_owned())
        .unwrap_or_default();
    let mut loaded = reconstruct::replay(text, &fallback, track_context)?;
    loaded.session.title = workspace.name;
    if loaded.session.working_directory.is_none() {
        loaded.session.working_directory = workspace.cwd;
    }
    Ok(loaded)
}
