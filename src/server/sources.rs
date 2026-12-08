//! Mixed local source discovery with per-source last-good catalogue retention.

use super::{
    catalog::{canonical_root, ScanError},
    watcher::WatchSignals,
    AppError, SessionFile,
};
use crate::{
    claude_code::{
        discovery::{self, Listing, ListingCache, TranscriptFile},
        FileKind,
    },
    codex::discovery::{self as codex_discovery, ListingCache as CodexListingCache, TitleIndex},
    copilot::discovery::{self as copilot_discovery, ListingCache as CopilotListingCache},
    discovery::DiscoveryError,
    domain::Harness,
    opencode::storage::{self, CatalogTracker},
    source::{
        claude_code_reference, codex_reference, copilot_reference, opencode_reference,
        SessionLocator,
    },
    vscode_copilot::discovery::{self as vscode_discovery, ListingCache as VsCodeListingCache},
};
use chrono::{DateTime, Utc};
use std::{
    collections::{HashMap, HashSet},
    fs,
    path::{Path, PathBuf},
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc, Mutex,
    },
};

#[cfg(test)]
#[test]
fn session_references_keep_their_existing_values() {
    let root = canonical_root(Path::new("fixtures/pi")).expect("fixture root");
    let pi = super::catalog::discover(&root, None)
        .expect("Pi sessions")
        .into_iter()
        .find(|entry| entry.file_name == "simple.jsonl")
        .expect("Pi fixture");
    let fallback = TranscriptFile {
        path: PathBuf::from("fallback.jsonl"),
        kind: FileKind::Subagent,
        stamp: crate::discovery::FileStamp {
            byte_size: 0,
            modified_nanos: None,
        },
        modified: None,
        metadata_stamp: None,
    };
    let references = [
        pi.id,
        opencode_reference("native-id"),
        claude_code_reference("native-id", None),
        claude_code_reference("native-id", Some("agent-id")),
        claude_code_fallback_reference(&fallback),
        codex_reference("native-id"),
        copilot_reference("native-id"),
        vscode_copilot_reference("native-id"),
    ];
    assert_eq!(
        references,
        [
            "pi-b23b39f035d5",
            "opencode-aa1df3e6ac6b",
            "claude-code-1707e344604f",
            "claude-code-f77a31648405",
            "claude-code-65df0603632a",
            "codex-75d7f0e4a3ac",
            "copilot-3f9e422bb032",
            "vscode-copilot-75d209591391",
        ]
    );
}

pub(super) struct SourceSet {
    /// Pi session folders: the user's own and bb's, or those given with `--session-root`.
    pub pi_roots: Vec<PathBuf>,
    pub databases: Vec<PathBuf>,
    pub claude_roots: Vec<PathBuf>,
    /// VS Code user data folders, for Copilot Chat sessions.
    pub vscode_user_dirs: Vec<PathBuf>,
    /// Codex home folders, each holding `sessions` and `archived_sessions`.
    pub codex_homes: Vec<PathBuf>,
    /// Copilot home folders, each holding `session-state`.
    pub copilot_homes: Vec<PathBuf>,
}

impl SourceSet {
    /// An explicit `--session-root` is Pi only: it turns off the OpenCode, Claude Code,
    /// VS Code, Codex and Copilot defaults unless their own flags are also given. `pi_defaults`
    /// and `vscode_defaults` are the default folders for those sources; those that exist are
    /// used.
    #[allow(clippy::too_many_arguments)]
    pub fn configured(
        pi_roots: Vec<PathBuf>,
        pi_defaults: &[PathBuf],
        databases: Vec<PathBuf>,
        claude_roots: Vec<PathBuf>,
        home: &Path,
        data_home: &Path,
        claude_config_dir: Option<&Path>,
        vscode_user_dirs: Vec<PathBuf>,
        vscode_defaults: &[PathBuf],
        codex_homes: Vec<PathBuf>,
        codex_home_env: Option<&Path>,
        copilot_homes: Vec<PathBuf>,
        copilot_home_env: Option<&Path>,
    ) -> Result<Self, AppError> {
        let explicit_pi = !pi_roots.is_empty();
        let default_databases = databases.is_empty() && !explicit_pi;
        let default_claude = claude_roots.is_empty() && !explicit_pi;
        let pi_candidates = if explicit_pi {
            pi_roots
        } else {
            pi_defaults
                .iter()
                .filter(|path| path.is_dir())
                .cloned()
                .collect()
        };
        let mut pi_roots = Vec::new();
        for root in pi_candidates {
            let root = canonical_root(&root)?;
            if !pi_roots.contains(&root) {
                pi_roots.push(root);
            }
        }
        let candidates = if default_databases {
            ["opencode.db", "opencode-stable.db"]
                .into_iter()
                .map(|name| data_home.join("opencode").join(name))
                .filter(|path| path.exists())
                .collect()
        } else {
            databases
        };
        let mut identities = HashSet::new();
        let mut databases = Vec::new();
        for path in candidates {
            let path = fs::canonicalize(path).map_err(|_| {
                AppError::Message("configured opencode database cannot be read".into())
            })?;
            if !fs::metadata(&path)?.is_file() {
                return Err(AppError::Message(
                    "configured opencode database is not a file".into(),
                ));
            }
            if identities.insert(path.clone()) {
                databases.push(path);
            }
        }
        let claude_candidates = if default_claude {
            let default = claude_config_dir
                .map_or_else(|| home.join(".claude"), Path::to_path_buf)
                .join("projects");
            if default.exists() {
                vec![default]
            } else {
                Vec::new()
            }
        } else {
            claude_roots
        };
        let mut claude_roots = Vec::new();
        for root in claude_candidates {
            let root = canonical_root(&root)?;
            if !claude_roots.contains(&root) {
                claude_roots.push(root);
            }
        }
        let vscode_candidates = if vscode_user_dirs.is_empty() && !explicit_pi {
            vscode_defaults
                .iter()
                .filter(|path| path.is_dir())
                .cloned()
                .collect()
        } else {
            vscode_user_dirs
        };
        let mut vscode_user_dirs = Vec::new();
        for folder in vscode_candidates {
            let folder = canonical_root(&folder)?;
            if !vscode_user_dirs.contains(&folder) {
                vscode_user_dirs.push(folder);
            }
        }
        let codex_candidates = if codex_homes.is_empty() && !explicit_pi {
            let default = codex_home_env.map_or_else(|| home.join(".codex"), Path::to_path_buf);
            if default.is_dir() {
                vec![default]
            } else {
                Vec::new()
            }
        } else {
            codex_homes
        };
        let mut codex_homes = Vec::new();
        for folder in codex_candidates {
            let folder = canonical_root(&folder)?;
            if !codex_homes.contains(&folder) {
                codex_homes.push(folder);
            }
        }
        let copilot_candidates = if copilot_homes.is_empty() && !explicit_pi {
            let default = copilot_home_env.map_or_else(|| home.join(".copilot"), Path::to_path_buf);
            if default.join("session-state").is_dir() {
                vec![default]
            } else {
                Vec::new()
            }
        } else {
            copilot_homes
        };
        let mut copilot_homes = Vec::new();
        for folder in copilot_candidates {
            let folder = canonical_root(&folder)?;
            if !copilot_homes.contains(&folder) {
                copilot_homes.push(folder);
            }
        }
        if pi_roots.is_empty()
            && databases.is_empty()
            && claude_roots.is_empty()
            && vscode_user_dirs.is_empty()
            && codex_homes.is_empty()
            && copilot_homes.is_empty()
        {
            return Err(AppError::Message(
                "no local sessions found; configure --session-root, --opencode-db, --claude-root, --vscode-user-dir, --codex-home or --copilot-home"
                    .into(),
            ));
        }
        Ok(Self {
            pi_roots,
            databases,
            claude_roots,
            vscode_user_dirs,
            codex_homes,
            copilot_homes,
        })
    }
}

/// VS Code's user data folders for this platform: `Code` and `Code - Insiders`.
pub(super) fn default_vscode_user_dirs(home: &Path) -> Vec<PathBuf> {
    let base = if cfg!(target_os = "macos") {
        home.join("Library/Application Support")
    } else if cfg!(windows) {
        std::env::var_os("APPDATA")
            .map(PathBuf::from)
            .filter(|path| path.is_absolute())
            .unwrap_or_else(|| home.join("AppData/Roaming"))
    } else {
        std::env::var_os("XDG_CONFIG_HOME")
            .map(PathBuf::from)
            .filter(|path| path.is_absolute())
            .unwrap_or_else(|| home.join(".config"))
    };
    ["Code", "Code - Insiders"]
        .into_iter()
        .map(|product| base.join(product).join("User"))
        .collect()
}

/// Where Pi and bb's Pi provider keep sessions by default, in order. Only absolute paths
/// from the environment and Pi's settings are used.
///
/// - Pi: `$PI_CODING_AGENT_SESSION_DIR`, then `sessionDir` in Pi's `settings.json`, then
///   `sessions` in Pi's agent folder (`$PI_CODING_AGENT_DIR`, default `~/.pi/agent`).
/// - bb: `$BB_PI_BRIDGE_SESSION_DIR`, otherwise
///   `~/.bb/plugins/provider-pi/bridge-data/sessions`, then the older
///   `~/.bb/pi-bridge-sessions`.
pub(super) fn default_pi_roots(home: &Path, env: impl Fn(&str) -> Option<PathBuf>) -> Vec<PathBuf> {
    let absolute = |path: PathBuf| path.is_absolute().then_some(path);
    let env = |name: &str| env(name).and_then(absolute);
    let agent_dir = env("PI_CODING_AGENT_DIR").unwrap_or_else(|| home.join(".pi/agent"));
    let setting = fs::read(agent_dir.join("settings.json"))
        .ok()
        .and_then(|bytes| serde_json::from_slice::<serde_json::Value>(&bytes).ok())
        .and_then(|settings| {
            let value = settings.get("sessionDir")?.as_str()?;
            match value.strip_prefix("~/") {
                Some(rest) => Some(home.join(rest)),
                None => absolute(PathBuf::from(value)),
            }
        });
    let mut roots: Vec<PathBuf> = env("PI_CODING_AGENT_SESSION_DIR")
        .into_iter()
        .chain(setting)
        .chain([agent_dir.join("sessions")])
        .chain([env("BB_PI_BRIDGE_SESSION_DIR")
            .unwrap_or_else(|| home.join(".bb/plugins/provider-pi/bridge-data/sessions"))])
        .chain([home.join(".bb/pi-bridge-sessions")])
        .collect();
    let mut seen = HashSet::new();
    roots.retain(|root| seen.insert(root.clone()));
    roots
}

pub(super) fn vscode_copilot_reference(session_id: &str) -> String {
    Harness::VsCodeCopilot.session_reference(|hash| {
        hash.update(b"id\0");
        hash.update(session_id.as_bytes());
    })
}

fn vscode_copilot_entry(
    file: vscode_discovery::SessionFile,
    listing: vscode_discovery::Listing,
) -> SessionFile {
    let file_name = file
        .path
        .file_name()
        .map(|name| name.to_string_lossy().into_owned())
        .unwrap_or_default();
    let session_id = listing
        .session_id
        .clone()
        .unwrap_or_else(|| file_name.trim_end_matches(".jsonl").to_owned());
    let short_id: String = session_id.chars().take(8).collect();
    let display_name = listing.title.clone().unwrap_or_else(|| {
        match listing
            .working_directory
            .as_deref()
            .and_then(|folder| folder.trim_end_matches('/').rsplit('/').next())
            .filter(|name| !name.is_empty())
        {
            Some(project) => format!("{project} · {short_id}"),
            None => short_id.clone(),
        }
    });
    let locator = crate::source::SessionLocator::File(crate::source::FileLocator {
        path: file.path,
        reader: crate::source::FileReader::VsCodeCopilot,
    });
    SessionFile {
        git_branch: None,
        git_branches: Vec::new(),
        first_prompt: listing.first_prompt,
        id: vscode_copilot_reference(&session_id),
        path: String::new(),
        file_name,
        display_name: display_name.chars().take(160).collect(),
        working_directory: listing.working_directory,
        started_at: listing
            .created_at_ms
            .and_then(DateTime::<Utc>::from_timestamp_millis),
        byte_size: Some(file.stamp.byte_size),
        modified_at: file.modified.map(DateTime::<Utc>::from),
        modified_nanos: file.stamp.modified_nanos,
        harness: locator.harness(),
        parent_reference: None,
        forked_from_reference: None,
        subagent_type: None,
        locator,
        source_revision: None,
        opencode_prompt: None,
    }
}

struct VsCodeCopilotSource {
    user_dir: PathBuf,
    listings: VsCodeListingCache,
    last_good: Vec<SessionFile>,
}

impl VsCodeCopilotSource {
    fn discover(&mut self, cancelled: &AtomicBool) -> Result<Vec<SessionFile>, DiscoveryError> {
        let files = vscode_discovery::find_files(&self.user_dir, Some(cancelled))?;
        self.listings.retain(&files);
        let mut entries = Vec::new();
        for file in files {
            if cancelled.load(Ordering::Acquire) {
                return Err(DiscoveryError::Cancelled);
            }
            // Most session files are chats that were opened and never used.
            if let Some(listing) = self
                .listings
                .listing(&file, vscode_discovery::read_listing)?
                .filter(|listing| listing.requests > 0)
            {
                entries.push(vscode_copilot_entry(file, listing));
            }
        }
        Ok(entries)
    }
}

/// A transcript without a session ID (for example one whose first record is
/// still being written) is listed under a reference derived from its file name.
fn claude_code_fallback_reference(file: &TranscriptFile) -> String {
    Harness::ClaudeCode.session_reference(|hash| {
        hash.update(b"file\0");
        hash.update(file.path.file_name().unwrap_or_default().as_encoded_bytes());
    })
}

fn claude_code_entry(file: TranscriptFile, listing: Listing) -> SessionFile {
    let file_name = file
        .path
        .file_name()
        .map(|name| name.to_string_lossy().into_owned())
        .unwrap_or_default();
    let session_id = listing.session_id.as_deref();
    let subagent = file.kind == FileKind::Subagent;
    let agent_id = listing.agent_id.as_deref().filter(|_| subagent);
    let id = session_id.map_or_else(
        || claude_code_fallback_reference(&file),
        |session_id| claude_code_reference(session_id, agent_id),
    );
    let short_id = session_id.map(|id| id.chars().take(8).collect::<String>());
    let project = listing
        .working_directory
        .as_deref()
        .and_then(|directory| Path::new(directory).file_name())
        .and_then(|name| name.to_str())
        .filter(|name| !name.is_empty());
    let fallback = || match (project, short_id.as_deref()) {
        (Some(project), Some(short_id)) => format!("{project} · {short_id}"),
        (Some(project), None) => project.to_owned(),
        (None, Some(short_id)) => short_id.to_owned(),
        (None, None) => file_name
            .trim_end_matches(".jsonl")
            .chars()
            .take(48)
            .collect(),
    };
    let display_name = if subagent {
        listing
            .subagent
            .as_ref()
            .and_then(|subagent| subagent.description.clone())
            .or_else(|| listing.title.clone())
            .or_else(|| agent_id.map(|agent_id| format!("Subagent · {agent_id}")))
            .unwrap_or_else(fallback)
    } else {
        listing.title.clone().unwrap_or_else(fallback)
    };
    let locator = crate::source::SessionLocator::File(crate::source::FileLocator {
        path: file.path,
        reader: crate::source::FileReader::ClaudeCode(file.kind),
    });
    SessionFile {
        git_branch: listing.git_branch,
        git_branches: listing.git_branches,
        first_prompt: listing.first_prompt,
        id,
        path: String::new(),
        file_name,
        display_name: display_name.chars().take(160).collect(),
        working_directory: listing.working_directory,
        started_at: listing
            .started_at
            .as_deref()
            .and_then(|timestamp| timestamp.parse::<DateTime<Utc>>().ok()),
        byte_size: Some(file.stamp.byte_size),
        modified_at: listing
            .last_activity_at
            .as_deref()
            .and_then(|timestamp| timestamp.parse::<DateTime<Utc>>().ok())
            .or_else(|| file.modified.map(DateTime::<Utc>::from)),
        modified_nanos: file.stamp.modified_nanos,
        harness: locator.harness(),
        parent_reference: session_id
            .filter(|_| subagent)
            .map(|session_id| claude_code_reference(session_id, None)),
        forked_from_reference: listing
            .fork_parent
            .as_deref()
            .filter(|_| !subagent)
            .map(|session_id| claude_code_reference(session_id, None)),
        subagent_type: listing
            .subagent
            .as_ref()
            .and_then(|subagent| subagent.agent_type.as_deref())
            .map(|agent_type| agent_type.chars().take(80).collect()),
        locator,
        source_revision: None,
        opencode_prompt: None,
    }
}

struct ClaudeCodeSource {
    root: PathBuf,
    listings: ListingCache,
    last_good: Vec<SessionFile>,
    history_redirects: HashMap<String, String>,
}

impl ClaudeCodeSource {
    fn discover(&mut self, cancelled: &AtomicBool) -> Result<Vec<SessionFile>, DiscoveryError> {
        let files = discovery::find_files(&self.root, Some(cancelled))?;
        self.listings.retain(&files);
        let mut entries = Vec::with_capacity(files.len());
        let mut history_redirects = HashMap::new();
        for file in files {
            if cancelled.load(Ordering::Acquire) {
                return Err(DiscoveryError::Cancelled);
            }
            if let Some(listing) = self.listings.listing(&file, discovery::read_listing)? {
                // Copies without calls can still connect a fork to its source.
                if !listing.has_responses {
                    if let (Some(id), Some(parent)) = (&listing.session_id, &listing.fork_parent) {
                        history_redirects.insert(
                            claude_code_reference(id, None),
                            claude_code_reference(parent, None),
                        );
                    }
                    continue;
                }
                entries.push(claude_code_entry(file, listing));
            }
        }
        self.history_redirects = history_redirects;
        Ok(entries)
    }
}

fn codex_entry(
    file: codex_discovery::SessionFile,
    listing: codex_discovery::Listing,
    title: Option<&str>,
) -> SessionFile {
    let file_name = file
        .path
        .file_name()
        .map(|name| name.to_string_lossy().into_owned())
        .unwrap_or_default();
    // `rollout-<start time>-<thread ID>.jsonl`, for a session whose first line is unfinished.
    let thread_id = listing.thread_id.clone().unwrap_or_else(|| {
        let stem = file_name
            .trim_end_matches(".zst")
            .trim_end_matches(".jsonl");
        stem.get(stem.len().saturating_sub(36)..)
            .unwrap_or(stem)
            .to_owned()
    });
    let short_id: String = thread_id.chars().take(8).collect();
    let project = listing
        .working_directory
        .as_deref()
        .and_then(|directory| Path::new(directory).file_name())
        .and_then(|name| name.to_str())
        .filter(|name| !name.is_empty());
    let child = listing.child.as_ref();
    let display_name = title
        .map(str::to_owned)
        .or_else(|| child.and_then(|child| child.nickname.clone()))
        .or_else(|| {
            child
                .filter(|child| child.kind.as_deref() == Some("guardian"))
                .map(|_| "Guardian review".to_owned())
        })
        .unwrap_or_else(|| match project {
            Some(project) => format!("{project} · {short_id}"),
            None => short_id.clone(),
        });
    let locator = crate::source::SessionLocator::File(crate::source::FileLocator {
        path: file.path,
        reader: crate::source::FileReader::Codex,
    });
    SessionFile {
        git_branch: listing.git_branch,
        git_branches: Vec::new(),
        first_prompt: listing.first_prompt,
        id: codex_reference(&thread_id),
        path: String::new(),
        file_name,
        display_name: display_name.chars().take(160).collect(),
        working_directory: listing.working_directory,
        started_at: listing
            .started_at
            .as_deref()
            .and_then(|timestamp| timestamp.parse::<DateTime<Utc>>().ok()),
        byte_size: Some(file.stamp.byte_size),
        modified_at: file.modified.map(DateTime::<Utc>::from),
        modified_nanos: file.stamp.modified_nanos,
        harness: locator.harness(),
        parent_reference: child.map(|child| codex_reference(&child.parent_thread_id)),
        forked_from_reference: listing
            .forked_from
            .as_deref()
            .filter(|_| child.is_none())
            .map(codex_reference),
        subagent_type: child
            .and_then(|child| child.kind.as_deref())
            .map(|kind| kind.chars().take(80).collect()),
        locator,
        source_revision: None,
        opencode_prompt: None,
    }
}

struct CodexSource {
    home: PathBuf,
    listings: CodexListingCache,
    titles: TitleIndex,
    last_good: Vec<SessionFile>,
    history_redirects: HashMap<String, String>,
}

impl CodexSource {
    fn discover(&mut self, cancelled: &AtomicBool) -> Result<Vec<SessionFile>, DiscoveryError> {
        let files = codex_discovery::find_files(&self.home, Some(cancelled))?;
        self.listings.retain(&files);
        self.titles.refresh(&self.home);
        let mut entries = Vec::with_capacity(files.len());
        let mut history_redirects = HashMap::new();
        for file in files {
            if cancelled.load(Ordering::Acquire) {
                return Err(DiscoveryError::Cancelled);
            }
            let Some(listing) = self
                .listings
                .listing(&file, codex_discovery::read_listing)?
            else {
                continue;
            };
            // Keep ancestry from files without calls so forks can link past them.
            if !listing.has_responses {
                if let (Some(id), Some(parent)) = (&listing.thread_id, &listing.forked_from) {
                    history_redirects.insert(codex_reference(id), codex_reference(parent));
                }
                continue;
            }
            let title = listing
                .thread_id
                .as_deref()
                .and_then(|id| self.titles.title(id));
            entries.push(codex_entry(file, listing, title));
        }
        self.history_redirects = history_redirects;
        Ok(entries)
    }
}

fn copilot_entry(
    file: copilot_discovery::SessionFile,
    listing: copilot_discovery::Listing,
) -> SessionFile {
    let file_name = file
        .path
        .file_name()
        .map(|name| name.to_string_lossy().into_owned())
        .unwrap_or_default();
    let workspace = listing.workspace;
    // The session folder is named after the session ID.
    let session_id = workspace.id.clone().unwrap_or_else(|| {
        file.path
            .parent()
            .and_then(Path::file_name)
            .map(|name| name.to_string_lossy().into_owned())
            .unwrap_or_default()
    });
    let short_id: String = session_id.chars().take(8).collect();
    let project = workspace
        .cwd
        .as_deref()
        .and_then(|directory| Path::new(directory).file_name())
        .and_then(|name| name.to_str())
        .filter(|name| !name.is_empty());
    let display_name = workspace.name.clone().unwrap_or_else(|| match project {
        Some(project) => format!("{project} · {short_id}"),
        None => short_id.clone(),
    });
    let locator = crate::source::SessionLocator::File(crate::source::FileLocator {
        path: file.path,
        reader: crate::source::FileReader::Copilot,
    });
    SessionFile {
        git_branch: listing.git_branch,
        git_branches: listing.git_branches,
        first_prompt: listing.first_prompt,
        id: copilot_reference(&session_id),
        path: String::new(),
        file_name,
        display_name: display_name.chars().take(160).collect(),
        working_directory: workspace.cwd,
        started_at: workspace
            .created_at
            .as_deref()
            .and_then(|timestamp| timestamp.parse::<DateTime<Utc>>().ok()),
        byte_size: Some(file.stamp.byte_size),
        modified_at: file.modified.map(DateTime::<Utc>::from),
        modified_nanos: file.stamp.modified_nanos,
        harness: locator.harness(),
        parent_reference: None,
        forked_from_reference: None,
        subagent_type: None,
        locator,
        source_revision: None,
        opencode_prompt: None,
    }
}

struct CopilotSource {
    home: PathBuf,
    listings: CopilotListingCache,
    last_good: Vec<SessionFile>,
}

impl CopilotSource {
    fn discover(&mut self, cancelled: &AtomicBool) -> Result<Vec<SessionFile>, DiscoveryError> {
        let files = copilot_discovery::find_files(&self.home, Some(cancelled))?;
        self.listings.retain(&files);
        let mut entries = Vec::new();
        for file in files {
            if cancelled.load(Ordering::Acquire) {
                return Err(DiscoveryError::Cancelled);
            }
            // A session with no reported call has nothing to show, so it is not offered.
            if let Some(listing) = self
                .listings
                .listing(&file, copilot_discovery::read_listing)?
                .filter(|listing| listing.has_responses)
            {
                entries.push(copilot_entry(file, listing));
            }
        }
        Ok(entries)
    }
}

struct DatabaseSource {
    path: PathBuf,
    tracker: Option<CatalogTracker>,
    last_good: Vec<SessionFile>,
    last_good_revision: Option<u64>,
    #[cfg(test)]
    discovery_attempts: usize,
    #[cfg(test)]
    after_first_row: Option<Box<dyn FnOnce() + Send>>,
}
struct PiSource {
    root: PathBuf,
    listings: super::catalog::PiListingCache,
    last_good: Vec<SessionFile>,
}

struct DiscoveryState {
    pi: Vec<PiSource>,
    databases: Vec<DatabaseSource>,
    claude_code: Vec<ClaudeCodeSource>,
    vscode_copilot: Vec<VsCodeCopilotSource>,
    codex: Vec<CodexSource>,
    copilot: Vec<CopilotSource>,
}

pub(super) struct MixedScanner {
    state: Mutex<DiscoveryState>,
    signals: Arc<WatchSignals>,
    read_opencode_prompts: bool,
}

impl MixedScanner {
    pub fn new(sources: &SourceSet, signals: Arc<WatchSignals>) -> Self {
        Self {
            signals,
            read_opencode_prompts: false,
            state: Mutex::new(DiscoveryState {
                pi: sources
                    .pi_roots
                    .iter()
                    .map(|root| PiSource {
                        root: root.clone(),
                        listings: super::catalog::PiListingCache::default(),
                        last_good: Vec::new(),
                    })
                    .collect(),
                databases: sources
                    .databases
                    .iter()
                    .map(|path| DatabaseSource {
                        path: path.clone(),
                        tracker: None,
                        last_good: Vec::new(),
                        last_good_revision: None,
                        #[cfg(test)]
                        discovery_attempts: 0,
                        #[cfg(test)]
                        after_first_row: None,
                    })
                    .collect(),
                claude_code: sources
                    .claude_roots
                    .iter()
                    .map(|root| ClaudeCodeSource {
                        root: root.clone(),
                        listings: ListingCache::default(),
                        last_good: Vec::new(),
                        history_redirects: HashMap::new(),
                    })
                    .collect(),
                vscode_copilot: sources
                    .vscode_user_dirs
                    .iter()
                    .map(|user_dir| VsCodeCopilotSource {
                        user_dir: user_dir.clone(),
                        listings: VsCodeListingCache::default(),
                        last_good: Vec::new(),
                    })
                    .collect(),
                codex: sources
                    .codex_homes
                    .iter()
                    .map(|home| CodexSource {
                        home: home.clone(),
                        listings: CodexListingCache::default(),
                        titles: TitleIndex::default(),
                        last_good: Vec::new(),
                        history_redirects: HashMap::new(),
                    })
                    .collect(),
                copilot: sources
                    .copilot_homes
                    .iter()
                    .map(|home| CopilotSource {
                        home: home.clone(),
                        listings: CopilotListingCache::default(),
                        last_good: Vec::new(),
                    })
                    .collect(),
            }),
        }
    }

    pub(super) fn with_opencode_prompts(mut self) -> Self {
        self.read_opencode_prompts = true;
        self
    }

    #[cfg(test)]
    pub(super) fn database_discovery_attempts(&self) -> Vec<usize> {
        self.state
            .lock()
            .expect("discovery state")
            .databases
            .iter()
            .map(|source| source.discovery_attempts)
            .collect()
    }

    #[cfg(test)]
    pub(super) fn after_first_database_row(
        &self,
        path: &Path,
        hook: impl FnOnce() + Send + 'static,
    ) {
        self.state
            .lock()
            .expect("discovery state")
            .databases
            .iter_mut()
            .find(|source| source.path == path)
            .expect("configured database")
            .after_first_row = Some(Box::new(hook));
    }

    /// The callback runs while holding the scanner lock, so no scan can start
    /// until it returns.
    pub(super) fn at_database_instance<T>(
        &self,
        path: &Path,
        instance: u64,
        operation: impl FnOnce() -> T,
    ) -> Option<T> {
        let state = self.state.lock().ok()?;
        let source = state.databases.iter().find(|source| source.path == path)?;
        source
            .tracker
            .as_ref()?
            .is_instance(path, instance)
            .then(operation)
    }

    /// One scanner runs at a time. Its mutex never crosses an await; source work
    /// runs on the scan coordinator's blocking worker, not an async executor.
    pub fn scan(&self, cancelled: Arc<AtomicBool>) -> Result<Vec<SessionFile>, ScanError> {
        let mut state = self
            .state
            .lock()
            .map_err(|_| ScanError::Transient("source catalogue unavailable".into()))?;
        let mut failed = false;
        for source in &mut state.pi {
            match fs::metadata(&source.root) {
                Err(error) if error.kind() == std::io::ErrorKind::NotFound => {
                    source.last_good.clear();
                    source.listings.retain(&[]);
                }
                _ => match super::catalog::discover_cached(
                    &source.root,
                    Some(&cancelled),
                    &mut source.listings,
                ) {
                    Ok(entries) => source.last_good = entries,
                    Err(ScanError::Cancelled) => return Err(ScanError::Cancelled),
                    Err(_) => failed = true,
                },
            }
        }
        for source in &mut state.databases {
            if cancelled.load(Ordering::Acquire) {
                return Err(ScanError::Cancelled);
            }
            // Reuse entries only after a successful observation. A missing database,
            // failure or cancellation must leave the next scan free to retry.
            let last_good_revision = source.last_good_revision.take();
            match fs::metadata(&source.path) {
                Err(error) if error.kind() == std::io::ErrorKind::NotFound => {
                    source.last_good.clear();
                    if let Some(tracker) = &mut source.tracker {
                        tracker.mark_missing();
                    }
                    continue;
                }
                Err(_) => {
                    failed = true;
                    continue;
                }
                Ok(_) => {}
            }
            let result = (|| {
                if source.tracker.is_none() {
                    source.tracker = Some(CatalogTracker::new(&source.path)?);
                }
                let tracker = source
                    .tracker
                    .as_mut()
                    .ok_or(storage::StorageError::InvalidRecords)?;
                let revision = tracker.observe(&source.path)?;
                let instance = tracker.instance();
                if cancelled.load(Ordering::Acquire) {
                    return Err(storage::StorageError::Cancelled);
                }
                if last_good_revision == Some(revision) {
                    source.last_good_revision = Some(revision);
                    return Ok(());
                }
                #[cfg(test)]
                let mut after_first_row = {
                    source.discovery_attempts += 1;
                    source.after_first_row.take()
                };
                let sessions = if self.read_opencode_prompts {
                    storage::discover(&source.path, Some(Arc::clone(&cancelled)))?
                } else {
                    storage::discover_listing(&source.path, Arc::clone(&cancelled), || {
                        #[cfg(test)]
                        if let Some(hook) = after_first_row.take() {
                            hook();
                        }
                    })?
                };
                let entries = sessions
                    .into_iter()
                    .map(|session| {
                        let locator = SessionLocator::OpenCode {
                            database: source.path.clone(),
                            native_id: session.id.clone(),
                        };
                        SessionFile {
                            git_branch: None,
                            git_branches: Vec::new(),
                            first_prompt: session.first_prompt,
                            id: opencode_reference(&session.id),
                            path: String::new(),
                            file_name: String::new(),
                            display_name: session.title.chars().take(160).collect(),
                            working_directory: Some(session.directory),
                            started_at: DateTime::<Utc>::from_timestamp_millis(
                                session.created_at_ms,
                            ),
                            byte_size: None,
                            modified_at: DateTime::<Utc>::from_timestamp_millis(
                                session.updated_at_ms,
                            ),
                            modified_nanos: None,
                            harness: locator.harness(),
                            parent_reference: session.parent_id.as_deref().map(opencode_reference),
                            forked_from_reference: None,
                            subagent_type: None,
                            locator,
                            source_revision: Some(revision),
                            opencode_prompt: Some(super::opencode_prompts::PromptState {
                                instance,
                                first_listed: revision,
                                read: false,
                            }),
                        }
                    })
                    .collect();
                if cancelled.load(Ordering::Acquire) {
                    return Err(storage::StorageError::Cancelled);
                }
                source.last_good = entries;
                // A concurrent commit leaves a valid listing. Keeping the revision
                // observed before the read makes the next scan refresh the entries.
                source.last_good_revision = Some(revision);
                Ok(())
            })();
            match result {
                Ok(()) => {}
                Err(storage::StorageError::Io(error))
                    if error.kind() == std::io::ErrorKind::NotFound =>
                {
                    source.last_good.clear();
                    if let Some(tracker) = &mut source.tracker {
                        tracker.mark_missing();
                    }
                }
                Err(storage::StorageError::Cancelled) => return Err(ScanError::Cancelled),
                Err(_) => failed = true,
            }
        }
        for source in &mut state.claude_code {
            if cancelled.load(Ordering::Acquire) {
                return Err(ScanError::Cancelled);
            }
            match fs::metadata(&source.root) {
                Err(error) if error.kind() == std::io::ErrorKind::NotFound => {
                    source.last_good.clear();
                    continue;
                }
                Err(_) => {
                    failed = true;
                    continue;
                }
                Ok(_) => {}
            }
            match source.discover(&cancelled) {
                Ok(entries) => source.last_good = entries,
                Err(DiscoveryError::Cancelled) => return Err(ScanError::Cancelled),
                Err(_) => failed = true,
            }
        }
        for source in &mut state.vscode_copilot {
            if cancelled.load(Ordering::Acquire) {
                return Err(ScanError::Cancelled);
            }
            match source.discover(&cancelled) {
                Ok(entries) => source.last_good = entries,
                Err(DiscoveryError::Cancelled) => return Err(ScanError::Cancelled),
                Err(_) => failed = true,
            }
        }
        for source in &mut state.codex {
            if cancelled.load(Ordering::Acquire) {
                return Err(ScanError::Cancelled);
            }
            match source.discover(&cancelled) {
                Ok(entries) => source.last_good = entries,
                Err(DiscoveryError::Cancelled) => return Err(ScanError::Cancelled),
                Err(_) => failed = true,
            }
        }
        for source in &mut state.copilot {
            if cancelled.load(Ordering::Acquire) {
                return Err(ScanError::Cancelled);
            }
            match source.discover(&cancelled) {
                Ok(entries) => source.last_good = entries,
                Err(DiscoveryError::Cancelled) => return Err(ScanError::Cancelled),
                Err(_) => failed = true,
            }
        }
        // A transient source read failure must not permanently disable healthy
        // filesystem watchers. A subsequent successful scan clears this state.
        self.signals
            .sources_degraded
            .store(failed, Ordering::Release);
        // Nested or repeated roots can find the same Pi file twice.
        let mut pi_paths = HashSet::new();
        let mut entries: Vec<SessionFile> = state
            .pi
            .iter()
            .flat_map(|source| &source.last_good)
            .filter(|entry| match &entry.locator {
                crate::source::SessionLocator::File(crate::source::FileLocator {
                    path,
                    reader: crate::source::FileReader::Pi,
                }) => pi_paths.insert(path.clone()),
                _ => true,
            })
            .cloned()
            .collect();
        for source in &state.databases {
            entries.extend(source.last_good.iter().cloned());
        }
        // Nested or repeated roots can find the same transcript twice.
        let mut claude_code_paths = HashSet::new();
        for source in &state.claude_code {
            entries.extend(
                source
                    .last_good
                    .iter()
                    .filter(|entry| match &entry.locator {
                        crate::source::SessionLocator::File(crate::source::FileLocator {
                            path,
                            reader: crate::source::FileReader::ClaudeCode(_),
                            ..
                        }) => claude_code_paths.insert(path.clone()),
                        _ => true,
                    })
                    .cloned(),
            );
        }
        let claude_ids: HashSet<_> = entries
            .iter()
            .filter(|entry| entry.harness == Harness::ClaudeCode)
            .map(|entry| entry.id.clone())
            .collect();
        let redirects: HashMap<&str, &str> = state
            .claude_code
            .iter()
            .flat_map(|source| &source.history_redirects)
            .map(|(id, parent)| (id.as_str(), parent.as_str()))
            .collect();
        for entry in entries
            .iter_mut()
            .filter(|entry| entry.harness == Harness::ClaudeCode)
        {
            if let Some(parent) = entry.forked_from_reference.as_deref() {
                let mut seen = HashSet::from([entry.id.as_str()]);
                let mut current = Some(parent);
                entry.forked_from_reference = loop {
                    let Some(id) = current.filter(|id| seen.insert(*id)) else {
                        break None;
                    };
                    if claude_ids.contains(id) {
                        break Some(id.to_owned());
                    }
                    current = redirects.get(id).copied();
                };
            }
        }
        // Repeated user data folders can find the same session twice.
        let mut vscode_paths = HashSet::new();
        for source in &state.vscode_copilot {
            entries.extend(
                source
                    .last_good
                    .iter()
                    .filter(|entry| match &entry.locator {
                        crate::source::SessionLocator::File(crate::source::FileLocator {
                            path,
                            reader: crate::source::FileReader::VsCodeCopilot,
                        }) => vscode_paths.insert(path.clone()),
                        _ => true,
                    })
                    .cloned(),
            );
        }
        // Repeated or nested home folders, or a session that is both in `sessions` and
        // `archived_sessions` while Codex moves it, can list the same thread twice. The
        // most recently changed copy is kept.
        let mut codex: Vec<&SessionFile> = state
            .codex
            .iter()
            .flat_map(|source| &source.last_good)
            .collect();
        codex.sort_by_key(|entry| std::cmp::Reverse(entry.modified_nanos));
        let mut codex_ids = HashSet::new();
        codex.retain(|entry| codex_ids.insert(entry.id.clone()));
        let history_redirects: HashMap<&str, &str> = state
            .codex
            .iter()
            .flat_map(|source| &source.history_redirects)
            .map(|(id, parent)| (id.as_str(), parent.as_str()))
            .collect();
        entries.extend(codex.into_iter().map(|entry| {
            let mut entry = entry.clone();
            if let Some(parent) = entry.forked_from_reference.as_deref() {
                let mut seen = HashSet::from([entry.id.as_str()]);
                let mut current = Some(parent);
                entry.forked_from_reference = loop {
                    let Some(id) = current.filter(|id| seen.insert(*id)) else {
                        break None;
                    };
                    if codex_ids.contains(id) {
                        break Some(id.to_owned());
                    }
                    current = history_redirects.get(id).copied();
                };
            }
            entry
        }));
        // Repeated home folders, or a copy of a session in another home folder, can list the
        // same session twice. The most recently changed copy is kept.
        let mut copilot: Vec<&SessionFile> = state
            .copilot
            .iter()
            .flat_map(|source| &source.last_good)
            .collect();
        copilot.sort_by_key(|entry| std::cmp::Reverse(entry.modified_nanos));
        let mut copilot_ids = HashSet::new();
        entries.extend(
            copilot
                .into_iter()
                .filter(|entry| copilot_ids.insert(entry.id.clone()))
                .cloned(),
        );
        entries.sort_by(|left, right| {
            right
                .modified_at
                .cmp(&left.modified_at)
                .then_with(|| left.id.cmp(&right.id))
        });
        Ok(entries)
    }
}
