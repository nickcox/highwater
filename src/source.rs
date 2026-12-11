//! Source-neutral local session loading. Catalogue authorization and caching
//! remain server responsibilities; never deserialize these locators from HTTP.

use crate::{
    domain::{Harness, Limitation, NormalizedSession, SourceError},
    opencode::{
        replay::{self, ReplayError},
        storage::{self, StorageError},
        usage::OutputAccounting,
    },
    pi::PiSourceAdapter,
};
use std::{
    collections::BTreeSet,
    fs::File,
    io::BufReader,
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
    /// The option that can restrict discovery to the location containing this session.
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

/// The portable reference an OpenCode session is listed under.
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

/// The portable reference a Copilot session is listed under.
pub(crate) fn copilot_reference(session_id: &str) -> String {
    Harness::Copilot.session_reference(|hash| {
        hash.update(b"id\0");
        hash.update(session_id.as_bytes());
    })
}

/// The portable reference a Codex thread is listed under.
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
    /// Limitations reported by the reader, if it provides them.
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

/// Synchronous, intended for a bounded blocking worker. No source mutation.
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
            // Session creation version is not enough to choose output accounting.
            // Keep ambiguous output unavailable instead of double-counting reasoning.
            let reconstructed = replay::reconstruct(snapshot, OutputAccounting::Unknown)?;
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

/// Load calls and typed prompts for the figures job, without requiring context reconstruction.
pub(crate) fn load_file_for_figures(locator: &FileLocator) -> Result<NormalizedSession, LoadError> {
    match locator.reader {
        FileReader::Pi => {
            let file = File::open(&locator.path).map_err(SourceError::Io)?;
            Ok(PiSourceAdapter.parse_figures(&mut BufReader::new(file))?)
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

/// Load exactly the file and reader supplied by discovery.
pub(crate) fn load_file(locator: &FileLocator) -> Result<LoadedSession, LoadError> {
    let path = &locator.path;
    match locator.reader {
        FileReader::Pi => {
            let (normalized, stats) = PiSourceAdapter.parse_path_with_stats(path)?;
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
            let loaded = crate::claude_code::load(path, kind).map_err(LoadError::ClaudeCode)?;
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
            let loaded = crate::vscode_copilot::load(path).map_err(LoadError::VsCodeCopilot)?;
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
            let loaded = crate::codex::load(path).map_err(LoadError::Codex)?;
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
            let loaded = crate::copilot::load(path).map_err(LoadError::Copilot)?;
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

/// Reports partial reconstruction only when the reader found limitations.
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

/// Analyses an OpenCode replay and adds its limitations as reconstruction coverage.
pub(crate) fn analyze_reconstructed(
    reconstructed: replay::ReplayResult,
    config: crate::analysis::AnalysisConfig,
) -> Result<crate::api::Analysis, crate::analysis::AnalysisError> {
    let mut analysis = crate::analysis::analyze(reconstructed.session, config)?;
    add_reconstruction(&mut analysis, reconstructed.limitations);
    Ok(analysis)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::domain::SessionSourceAdapter;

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
        let expected = PiSourceAdapter
            .parse(&mut std::io::BufReader::new(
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
