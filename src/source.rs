//! Source-neutral local session loading. Catalogue authorization and caching
//! remain server responsibilities; never deserialize these locators from HTTP.

use crate::{
    domain::{Harness, Limitation, NormalizedSession, SourceError},
    opencode::{
        replay::{self, ReplayError},
        storage::{self, StorageError},
    },
    pi,
};
use std::{
    collections::BTreeSet,
    fs::File,
    io::{self, BufRead, BufReader},
    path::PathBuf,
    sync::{atomic::AtomicBool, Arc},
};
use thiserror::Error;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub(crate) enum FileReader {
    Pi,
    ClaudeCode(crate::claude_code::FileKind),
    VsCodeCopilot,
    Codex,
    Copilot,
}

#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub(crate) struct FileLocator {
    pub path: PathBuf,
    pub reader: FileReader,
}

#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub(crate) enum SessionLocator {
    File(FileLocator),
    OpenCode {
        database: PathBuf,
        native_id: String,
    },
}

impl SessionLocator {
    pub(crate) fn source_option(&self) -> &'static str {
        match self {
            Self::File(file) => match file.reader {
                FileReader::Pi => "--pi-root",
                FileReader::ClaudeCode(_) => "--claude-root",
                FileReader::VsCodeCopilot => "--vscode-user-dir",
                FileReader::Codex => "--codex-home",
                FileReader::Copilot => "--copilot-home",
            },
            Self::OpenCode { .. } => "--opencode-db",
        }
    }

    pub(crate) fn path(&self) -> &std::path::Path {
        match self {
            Self::File(file) => &file.path,
            Self::OpenCode { database, .. } => database,
        }
    }

    pub(crate) fn harness(&self) -> Harness {
        match self {
            Self::File(file) => match file.reader {
                FileReader::Pi => Harness::Pi,
                FileReader::ClaudeCode(_) => Harness::ClaudeCode,
                FileReader::VsCodeCopilot => Harness::VsCodeCopilot,
                FileReader::Codex => Harness::Codex,
                FileReader::Copilot => Harness::Copilot,
            },
            Self::OpenCode { .. } => Harness::OpenCode,
        }
    }
}

pub(crate) fn opencode_reference(native_id: &str) -> String {
    Harness::OpenCode.session_reference(|hash| {
        hash.update(b"id\0");
        hash.update(native_id.as_bytes());
    })
}

/// Main sessions and subagents get different references, because a subagent's
/// records carry its parent's session ID.
pub(crate) fn claude_code_reference(session_id: &str, agent_id: Option<&str>) -> String {
    Harness::ClaudeCode.session_reference(|hash| {
        hash.update(b"id\0");
        hash.update(session_id.as_bytes());
        if let Some(agent_id) = agent_id {
            hash.update(b"\0agent\0");
            hash.update(agent_id.as_bytes());
        }
    })
}

pub(crate) fn copilot_reference(session_id: &str) -> String {
    Harness::Copilot.session_reference(|hash| {
        hash.update(b"id\0");
        hash.update(session_id.as_bytes());
    })
}

pub(crate) fn codex_reference(thread_id: &str) -> String {
    Harness::Codex.session_reference(|hash| {
        hash.update(b"id\0");
        hash.update(thread_id.as_bytes());
    })
}

#[derive(Debug, Clone, Copy)]
pub(crate) struct LoadStats {
    pub records: usize,
    pub selected_records: usize,
}

#[derive(Debug)]
pub(crate) struct LoadedSession {
    pub normalized: NormalizedSession,
    pub stats: LoadStats,
    pub limitations: BTreeSet<Limitation>,
}

#[derive(Debug, Error)]
pub(crate) enum LoadError {
    #[error("pi session cannot be loaded")]
    Pi(#[from] SourceError),
    #[error("opencode storage cannot be loaded")]
    Storage(#[from] StorageError),
    #[error("opencode conversation cannot be reconstructed")]
    Replay(#[from] ReplayError),
    #[error("claude code transcript cannot be loaded")]
    ClaudeCode(#[source] SourceError),
    #[error("vs code copilot session cannot be loaded")]
    VsCodeCopilot(#[source] SourceError),
    #[error("codex session cannot be loaded")]
    Codex(#[source] SourceError),
    #[error("copilot session cannot be loaded")]
    Copilot(#[source] SourceError),
}

/// The record excludes the line ending. Pi also needs its original key order.
/// An invalid last line without LF may still be in progress, even mid-character.
pub(crate) fn read_json_lines(
    mut input: impl BufRead,
    mut visit: impl FnMut(usize, &str, serde_json::Value) -> Result<(), SourceError>,
) -> Result<(), SourceError> {
    let mut raw = Vec::new();
    for line in 1.. {
        raw.clear();
        if input.read_until(b'\n', &mut raw).map_err(SourceError::Io)? == 0 {
            break;
        }
        let terminated = raw.ends_with(b"\n");
        let record = match std::str::from_utf8(&raw) {
            Ok(text) => text.trim_end_matches(['\n', '\r']),
            Err(_) if !terminated => break,
            Err(error) => {
                return Err(SourceError::Io(io::Error::new(
                    io::ErrorKind::InvalidData,
                    format!("line {line}: {error}"),
                )))
            }
        };
        if record.trim().is_empty() {
            continue;
        }
        match serde_json::from_str(record) {
            Ok(value) => visit(line, record, value)?,
            Err(_) if !terminated => break,
            Err(source) => return Err(SourceError::Json { line, source }),
        }
    }
    Ok(())
}

/// Run this synchronous loader on a bounded blocking worker.
pub(crate) fn load(
    locator: &SessionLocator,
    cancelled: Option<Arc<AtomicBool>>,
) -> Result<LoadedSession, LoadError> {
    match locator {
        SessionLocator::File(file) => load_file(file),
        SessionLocator::OpenCode {
            database,
            native_id,
        } => {
            let snapshot = storage::load_session(database, native_id, cancelled)?;
            let records = snapshot
                .messages
                .iter()
                .map(|message| 1 + message.parts.len())
                .sum();
            let reconstructed = replay::reconstruct(snapshot)?;
            Ok(LoadedSession {
                normalized: reconstructed.session,
                stats: LoadStats {
                    records,
                    selected_records: records,
                },
                limitations: reconstructed.limitations,
            })
        }
    }
}

/// Preserve the reader's distinction between absent and unreadable traces.
pub(crate) fn load_file_for_statistics(
    locator: &FileLocator,
) -> Result<(NormalizedSession, bool), LoadError> {
    if locator.reader == FileReader::VsCodeCopilot {
        let loaded = crate::vscode_copilot::load_for_figures(&locator.path)
            .map_err(LoadError::VsCodeCopilot)?;
        return Ok((
            loaded.session,
            loaded
                .limitations
                .contains(&Limitation::TraceRecordsUnreadable),
        ));
    }
    load_file_for_figures(locator).map(|session| (session, false))
}

pub(crate) fn load_file_for_figures(locator: &FileLocator) -> Result<NormalizedSession, LoadError> {
    match locator.reader {
        FileReader::Pi => {
            let file = File::open(&locator.path).map_err(SourceError::Io)?;
            Ok(pi::parse_figures(&mut BufReader::new(file))?)
        }
        FileReader::ClaudeCode(kind) => crate::claude_code::load_for_figures(&locator.path, kind)
            .map(|loaded| loaded.session)
            .map_err(LoadError::ClaudeCode),
        FileReader::Codex => crate::codex::load_for_figures(&locator.path)
            .map(|loaded| loaded.session)
            .map_err(LoadError::Codex),
        FileReader::Copilot => crate::copilot::load_for_figures(&locator.path)
            .map(|loaded| loaded.session)
            .map_err(LoadError::Copilot),
        FileReader::VsCodeCopilot => crate::vscode_copilot::load_for_figures(&locator.path)
            .map(|loaded| loaded.session)
            .map_err(LoadError::VsCodeCopilot),
    }
}

pub(crate) fn load_file(locator: &FileLocator) -> Result<LoadedSession, LoadError> {
    let file = File::open(&locator.path).map_err(|error| {
        let error = SourceError::Io(error);
        match locator.reader {
            FileReader::Pi => LoadError::Pi(error),
            FileReader::ClaudeCode(_) => LoadError::ClaudeCode(error),
            FileReader::VsCodeCopilot => LoadError::VsCodeCopilot(error),
            FileReader::Codex => LoadError::Codex(error),
            FileReader::Copilot => LoadError::Copilot(error),
        }
    })?;
    load_file_from(locator, &mut BufReader::new(file))
}

/// Files beside the session are still read from their paths.
pub(crate) fn load_file_from(
    locator: &FileLocator,
    input: &mut dyn BufRead,
) -> Result<LoadedSession, LoadError> {
    let path = &locator.path;
    match locator.reader {
        FileReader::Pi => {
            let (normalized, stats) = pi::parse_with_stats(input)?;
            Ok(LoadedSession {
                normalized,
                stats: LoadStats {
                    records: stats.entries,
                    selected_records: stats.selected_entries,
                },
                limitations: BTreeSet::new(),
            })
        }
        FileReader::ClaudeCode(kind) => {
            let loaded = crate::claude_code::load_reader(input, kind, true)
                .map_err(LoadError::ClaudeCode)?;
            Ok(LoadedSession {
                normalized: loaded.session,
                stats: LoadStats {
                    records: loaded.records,
                    selected_records: loaded.selected_records,
                },
                limitations: loaded.limitations,
            })
        }
        FileReader::VsCodeCopilot => {
            let loaded = crate::vscode_copilot::load_reader(path, input, true)
                .map_err(LoadError::VsCodeCopilot)?;
            Ok(LoadedSession {
                normalized: loaded.session,
                stats: LoadStats {
                    records: loaded.records,
                    selected_records: loaded.records,
                },
                limitations: loaded.limitations,
            })
        }
        FileReader::Codex => {
            let loaded = crate::codex::load_reader(path, input, true).map_err(LoadError::Codex)?;
            Ok(LoadedSession {
                normalized: loaded.session,
                stats: LoadStats {
                    records: loaded.records,
                    selected_records: loaded.records,
                },
                limitations: loaded.limitations,
            })
        }
        FileReader::Copilot => {
            let loaded =
                crate::copilot::load_reader(path, input, true).map_err(LoadError::Copilot)?;
            Ok(LoadedSession {
                normalized: loaded.session,
                stats: LoadStats {
                    records: loaded.records,
                    selected_records: loaded.records,
                },
                limitations: loaded.limitations,
            })
        }
    }
}

pub(crate) fn add_reconstruction(
    analysis: &mut crate::api::Analysis,
    limitations: BTreeSet<Limitation>,
) {
    analysis.reconstruction =
        (!limitations.is_empty()).then(|| crate::api::ReconstructionCoverage {
            status: "partial",
            explanation_codes: limitations
                .into_iter()
                .map(|code| code.as_str().to_owned())
                .collect(),
        });
}

pub(crate) fn analyze_reconstructed(
    reconstructed: replay::ReplayResult,
    config: crate::analysis::AnalysisConfig,
) -> Result<crate::api::Analysis, crate::analysis::AnalysisError> {
    let mut analysis = crate::analysis::analyze(reconstructed.session, config)?;
    add_reconstruction(&mut analysis, reconstructed.limitations);
    Ok(analysis)
}

#[cfg(test)]
mod prompt_tests;

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pi_loading_preserves_existing_normalization_and_stats() {
        let path = PathBuf::from("fixtures/pi/simple.jsonl");
        let loaded = load(
            &crate::source::SessionLocator::File(crate::source::FileLocator {
                path: path.clone(),
                reader: crate::source::FileReader::Pi,
            }),
            None,
        )
        .expect("source loading");
        let expected = pi::parse(&mut std::io::BufReader::new(
            std::fs::File::open(path).expect("fixture"),
        ))
        .expect("Pi baseline");
        assert_eq!(loaded.normalized.id, expected.id);
        assert_eq!(
            loaded.normalized.model_calls.len(),
            expected.model_calls.len()
        );
        assert_eq!(
            loaded
                .normalized
                .context_items
                .iter()
                .map(|item| &item.id)
                .collect::<Vec<_>>(),
            expected
                .context_items
                .iter()
                .map(|item| &item.id)
                .collect::<Vec<_>>()
        );
        assert!(loaded.stats.records >= loaded.stats.selected_records);
        assert!(loaded.limitations.is_empty());
    }
}
