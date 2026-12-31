pub(super) mod lazy;

use super::{
    catalog::{canonical_source, session_name, ScanError},
    watcher::WatchSignals,
    AppError, SessionFile, SourceArgs,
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

#[test]
fn fallback_ids_keep_only_the_visible_suffix_even_without_a_prompt() {
    let file = TranscriptFile {
        path: PathBuf::from("synthetic.jsonl"),
        kind: FileKind::Main,
        stamp: crate::discovery::FileStamp {
            byte_size: 0,
            modified_nanos: None,
        },
        modified: None,
        metadata_stamp: None,
    };
    for (length, visible) in [(160, ""), (157, ""), (155, "é🍎"), (149, "é🍎345678")] {
        let project = "界".repeat(length);
        let entry = claude_code_entry(
            file.clone(),
            Listing {
                session_id: Some("é🍎3456789".into()),
                working_directory: Some(format!("/{project}")),
                ..Default::default()
            },
        );
        assert_eq!(
            entry.display_name,
            format!("{project} · é🍎345678")
                .chars()
                .take(160)
                .collect::<String>()
        );
        assert_eq!(entry.fallback_id.as_deref(), Some(visible));
    }
    for id in [
        "abcdef12a".to_owned(),
        "abcdef12b".to_owned(),
        "界".repeat(160),
    ] {
        let entry = claude_code_entry(
            TranscriptFile {
                kind: FileKind::Subagent,
                ..file.clone()
            },
            Listing {
                agent_id: Some(id.clone()),
                ..Default::default()
            },
        );
        let visible = id
            .chars()
            .take(160 - "Subagent · ".chars().count())
            .collect::<String>();
        assert_eq!(entry.display_name, format!("Subagent · {visible}"));
        assert_eq!(entry.fallback_id, Some(visible));
    }
}

#[cfg(test)]
#[test]
fn session_references_keep_their_existing_values() {
    let root =
        canonical_source(Path::new("fixtures/pi"), "--pi-root", false).expect("fixture root");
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
    pub pi_roots: Vec<PathBuf>,
    pub databases: Vec<PathBuf>,
    pub claude_roots: Vec<PathBuf>,
    pub vscode_user_dirs: Vec<PathBuf>,
    pub codex_homes: Vec<PathBuf>,
    pub copilot_homes: Vec<PathBuf>,
    pub searched: Vec<SearchLocation>,
}

#[derive(Clone, serde::Serialize)]
pub(super) struct SearchLocation {
    #[serde(skip)]
    harness: Harness,
    label: &'static str,
    option: &'static str,
    paths: Vec<String>,
}

pub(super) const SOURCES_HELP_URL: &str = concat!(env!("CARGO_PKG_REPOSITORY"), "/#run");

pub(super) fn empty_state_text(searched: &[SearchLocation]) -> String {
    let mut lines = vec!["No local sessions found. Locations checked:".to_owned()];
    for source in searched {
        lines.push(format!(
            "  {} ({}):",
            source.harness.display_name(),
            source.option
        ));
        if source.paths.is_empty() {
            lines.push("    Not searched.".into());
        }
        lines.extend(source.paths.iter().map(|path| format!("    {path}")));
    }
    lines.push(format!(
        "See {SOURCES_HELP_URL} for help finding your sessions."
    ));
    lines.join("\n")
}

impl SourceSet {
    #[allow(clippy::too_many_arguments)]
    pub fn configured(
        args: SourceArgs,
        pi_defaults: &[PathBuf],
        home: &Path,
        data_home: &Path,
        claude_config_dir: Option<&Path>,
        vscode_defaults: &[PathBuf],
        codex_home_env: Option<&Path>,
        copilot_home_env: Option<&Path>,
        only: Option<Harness>,
    ) -> Result<Self, AppError> {
        let mut searched = Vec::new();
        let mut select =
            |harness: Harness, option, explicit: Vec<PathBuf>, defaults: Vec<PathBuf>| {
                let is_explicit = !explicit.is_empty();
                let paths = if only.is_some_and(|h| h != harness) {
                    Vec::new()
                } else if !is_explicit {
                    if !args.no_default_sources {
                        defaults
                    } else {
                        Vec::new()
                    }
                } else {
                    explicit
                };
                let file = harness == Harness::OpenCode;
                let mut resolved = Vec::new();
                let mut checked = Vec::new();
                for path in paths {
                    let path = if harness == Harness::VsCodeCopilot
                        && path.join("User").is_dir()
                        && !vscode_discovery::session_folders(&path)
                            .iter()
                            .any(|path| path.is_dir())
                    {
                        path.join("User")
                    } else {
                        path
                    };
                    checked.push(path.display().to_string());
                    let available = match harness {
                        Harness::OpenCode | Harness::ClaudeCode => path.exists(),
                        _ => path.is_dir(),
                    };
                    if is_explicit || available {
                        let location = canonical_source(&path, option, file)?;
                        if !resolved.contains(&location) {
                            resolved.push(location);
                        }
                    }
                }
                searched.push(SearchLocation {
                    harness,
                    label: harness.legacy_name(),
                    option,
                    paths: checked,
                });
                Ok::<_, AppError>(resolved)
            };
        let pi_roots = select(Harness::Pi, "--pi-root", args.pi_root, pi_defaults.to_vec())?;
        let databases = select(
            Harness::OpenCode,
            "--opencode-db",
            args.opencode_db,
            ["opencode.db", "opencode-stable.db"]
                .map(|name| data_home.join("opencode").join(name))
                .into(),
        )?;
        let claude_roots = select(
            Harness::ClaudeCode,
            "--claude-root",
            args.claude_root,
            vec![claude_config_dir
                .map_or_else(|| home.join(".claude"), Path::to_path_buf)
                .join("projects")],
        )?;
        let vscode_user_dirs = select(
            Harness::VsCodeCopilot,
            "--vscode-user-dir",
            args.vscode_user_dir,
            vscode_defaults.to_vec(),
        )?;
        let codex_homes = select(
            Harness::Codex,
            "--codex-home",
            args.codex_home,
            vec![codex_home_env.map_or_else(|| home.join(".codex"), Path::to_path_buf)],
        )?;
        let copilot_homes = select(
            Harness::Copilot,
            "--copilot-home",
            args.copilot_home,
            vec![copilot_home_env.map_or_else(|| home.join(".copilot"), Path::to_path_buf)],
        )?;
        Ok(Self {
            pi_roots,
            databases,
            claude_roots,
            vscode_user_dirs,
            codex_homes,
            copilot_homes,
            searched,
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
            .unwrap_or_else(|| home.join("AppData").join("Roaming"))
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

/// Only absolute paths are accepted from Pi's settings and environment variables.
pub(super) fn default_pi_roots(home: &Path, env: impl Fn(&str) -> Option<PathBuf>) -> Vec<PathBuf> {
    let absolute = |path: PathBuf| path.is_absolute().then_some(path);
    let env = |name: &str| env(name).and_then(absolute);
    let agent_dir = env("PI_CODING_AGENT_DIR").unwrap_or_else(|| home.join(".pi").join("agent"));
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
    let bb = home.join(".bb");
    let mut roots: Vec<PathBuf> = env("PI_CODING_AGENT_SESSION_DIR")
        .into_iter()
        .chain(setting)
        .chain([agent_dir.join("sessions")])
        .chain([env("BB_PI_BRIDGE_SESSION_DIR").unwrap_or_else(|| {
            bb.join("plugins")
                .join("provider-pi")
                .join("bridge-data")
                .join("sessions")
        })])
        // Older bb installations may still have sessions in this folder.
        .chain([bb.join("pi-bridge-sessions")])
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

// These file sources cap catalogue titles at 160 characters. The fallback ID is
// always a suffix, so only keep the part still present after truncation.
fn limited_title((title, fallback_id): (String, Option<String>)) -> (String, Option<String>) {
    let display_name: String = title.chars().take(160).collect();
    let visible_id = fallback_id.map(|id| {
        let start = title.len() - id.len();
        display_name.get(start..).unwrap_or_default().to_owned()
    });
    (display_name, visible_id)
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
    let (display_name, fallback_id) = limited_title(session_name(
        listing.title.clone(),
        listing.working_directory.as_deref(),
        Some(&session_id),
        None,
    ));
    let locator = crate::source::SessionLocator::File(crate::source::FileLocator {
        path: file.path,
        reader: crate::source::FileReader::VsCodeCopilot,
    });
    SessionFile {
        git_branch: None,
        git_branches: Vec::new(),
        fallback_id,
        first_prompt: listing.first_prompt,
        id: vscode_copilot_reference(&session_id),
        path: String::new(),
        file_name,
        display_name,
        working_directory: listing.working_directory,
        started_at: listing
            .created_at_ms
            .and_then(DateTime::<Utc>::from_timestamp_millis),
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
    let title = if subagent {
        listing
            .subagent
            .as_ref()
            .and_then(|subagent| subagent.description.clone())
            .or_else(|| listing.title.clone())
    } else {
        listing.title.clone()
    };
    let (display_name, fallback_id) = limited_title(match (title, agent_id) {
        (None, Some(id)) => (format!("Subagent · {id}"), Some(id.to_owned())),
        (title, _) => session_name(
            title,
            listing.working_directory.as_deref(),
            session_id,
            session_id
                .is_none()
                .then(|| file_name.trim_end_matches(".jsonl")),
        ),
    });
    let locator = crate::source::SessionLocator::File(crate::source::FileLocator {
        path: file.path,
        reader: crate::source::FileReader::ClaudeCode(file.kind),
    });
    let last_activity_at = listing
        .last_activity_at
        .as_deref()
        .and_then(|timestamp| timestamp.parse::<DateTime<Utc>>().ok());
    SessionFile {
        git_branch: listing.git_branch,
        git_branches: listing.git_branches,
        fallback_id,
        first_prompt: listing.first_prompt,
        id,
        path: String::new(),
        file_name,
        display_name,
        working_directory: listing.working_directory,
        started_at: listing
            .started_at
            .as_deref()
            .and_then(|timestamp| timestamp.parse::<DateTime<Utc>>().ok()),
        byte_size: Some(file.stamp.byte_size),
        last_activity_at,
        modified_at: last_activity_at.or_else(|| file.modified.map(DateTime::<Utc>::from)),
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
        opencode: None,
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
    let child = listing.child.as_ref();
    let title = title
        .map(str::to_owned)
        .or_else(|| child.and_then(|child| child.nickname.clone()))
        .or_else(|| {
            child
                .filter(|child| child.kind.as_deref() == Some("guardian"))
                .map(|_| "Guardian review".to_owned())
        });
    let (display_name, fallback_id) = limited_title(session_name(
        title,
        listing.working_directory.as_deref(),
        Some(&thread_id),
        None,
    ));
    let locator = crate::source::SessionLocator::File(crate::source::FileLocator {
        path: file.path,
        reader: crate::source::FileReader::Codex,
    });
    SessionFile {
        git_branch: listing.git_branch,
        git_branches: Vec::new(),
        fallback_id,
        first_prompt: listing.first_prompt,
        id: codex_reference(&thread_id),
        path: String::new(),
        file_name,
        display_name,
        working_directory: listing.working_directory,
        started_at: listing
            .started_at
            .as_deref()
            .and_then(|timestamp| timestamp.parse::<DateTime<Utc>>().ok()),
        last_activity_at: None,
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
        opencode: None,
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
    let session_id = workspace.id.clone().unwrap_or_else(|| {
        file.path
            .parent()
            .and_then(Path::file_name)
            .map(|name| name.to_string_lossy().into_owned())
            .unwrap_or_default()
    });
    let (display_name, fallback_id) = limited_title(session_name(
        workspace.name.clone(),
        workspace.cwd.as_deref(),
        Some(&session_id),
        None,
    ));
    let locator = crate::source::SessionLocator::File(crate::source::FileLocator {
        path: file.path,
        reader: crate::source::FileReader::Copilot,
    });
    SessionFile {
        git_branch: listing.git_branch,
        git_branches: listing.git_branches,
        first_prompt: listing.first_prompt,
        fallback_id,
        id: copilot_reference(&session_id),
        path: String::new(),
        file_name,
        display_name,
        working_directory: workspace.cwd,
        started_at: workspace
            .created_at
            .as_deref()
            .and_then(|timestamp| timestamp.parse::<DateTime<Utc>>().ok()),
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
    pub(super) fn release_database_for_replacement(&self, path: &Path) {
        let mut state = self.state.lock().unwrap();
        let source = state.databases.iter_mut().find(|s| s.path == path).unwrap();
        source.tracker.as_mut().unwrap().release_for_replacement();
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

    /// Check a statistics read against the same connection that observed the listing.
    pub(super) fn database_revision(&self, path: &Path) -> Option<(u64, u64)> {
        let mut state = self.state.lock().ok()?;
        let tracker = state
            .databases
            .iter_mut()
            .find(|source| source.path == path)?
            .tracker
            .as_mut()?;
        let revision = tracker.observe(path).ok()?;
        Some((tracker.instance(), revision))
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

    #[cfg(test)]
    pub(super) fn pi_listing_reads(&self) -> usize {
        self.state
            .lock()
            .unwrap()
            .pi
            .iter()
            .map(|source| source.listings.reads)
            .sum()
    }

    pub fn scan(&self, cancelled: Arc<AtomicBool>) -> Result<Vec<SessionFile>, ScanError> {
        self.scan_providers(cancelled, false)
    }

    pub(super) fn initial_server_scan(
        &self,
        cancelled: Arc<AtomicBool>,
    ) -> Result<Vec<SessionFile>, ScanError> {
        self.scan_providers(cancelled, true)
    }

    /// The scanner mutex never crosses an await because source reads run on a blocking worker.
    fn scan_providers(
        &self,
        cancelled: Arc<AtomicBool>,
        parallel: bool,
    ) -> Result<Vec<SessionFile>, ScanError> {
        let mut state = self
            .state
            .lock()
            .map_err(|_| ScanError::Transient("source catalogue unavailable".into()))?;
        let failed = self.discover(&mut state, cancelled, parallel)?;
        Ok(self.aggregate(&state, failed))
    }

    fn discover(
        &self,
        state: &mut DiscoveryState,
        cancelled: Arc<AtomicBool>,
        parallel: bool,
    ) -> Result<bool, ScanError> {
        if cancelled.load(Ordering::Acquire) {
            return Err(ScanError::Cancelled);
        }
        type Job<'a> = Box<dyn FnMut() -> Result<bool, ScanError> + Send + 'a>;
        let mut jobs: Vec<Job<'_>> = Vec::new();
        if !state.pi.is_empty() {
            jobs.push(Box::new(|| scan_pi(&mut state.pi, &cancelled)));
        }
        if !state.databases.is_empty() {
            jobs.push(Box::new(|| {
                self.scan_databases(&mut state.databases, &cancelled)
            }));
        }
        if !state.claude_code.is_empty() {
            jobs.push(Box::new(|| scan_claude(&mut state.claude_code, &cancelled)));
        }
        if !state.vscode_copilot.is_empty() {
            jobs.push(Box::new(|| {
                scan_vscode(&mut state.vscode_copilot, &cancelled)
            }));
        }
        if !state.codex.is_empty() {
            jobs.push(Box::new(|| scan_codex(&mut state.codex, &cancelled)));
        }
        if !state.copilot.is_empty() {
            jobs.push(Box::new(|| scan_copilot(&mut state.copilot, &cancelled)));
        }
        let mut results = Vec::new();
        results.resize_with(jobs.len(), || None);
        if parallel && jobs.len() > 1 {
            std::thread::scope(|scope| {
                for (job, result) in jobs.iter_mut().zip(&mut results) {
                    // If spawning fails, the empty result makes us run this job after joining.
                    let _ =
                        std::thread::Builder::new().spawn_scoped(scope, || *result = Some(job()));
                }
            });
        }
        let mut failed = false;
        for (job, result) in jobs.into_iter().zip(results) {
            failed |= result.unwrap_or_else(job)?;
        }
        Ok(failed)
    }
}

fn scan_pi(sources: &mut [PiSource], cancelled: &AtomicBool) -> Result<bool, ScanError> {
    let mut failed = false;
    for source in sources {
        match fs::metadata(&source.root) {
            Err(error) if error.kind() == std::io::ErrorKind::NotFound => {
                source.last_good.clear();
                source.listings.clear();
            }
            _ => match super::catalog::discover_cached(
                &source.root,
                Some(cancelled),
                &mut source.listings,
            ) {
                Ok(entries) => source.last_good = entries,
                Err(ScanError::Cancelled) => return Err(ScanError::Cancelled),
                Err(_) => failed = true,
            },
        }
    }
    Ok(failed)
}

impl MixedScanner {
    fn scan_databases(
        &self,
        sources: &mut [DatabaseSource],
        cancelled: &Arc<AtomicBool>,
    ) -> Result<bool, ScanError> {
        let mut failed = false;
        for source in sources {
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
                    storage::discover(&source.path, Some(Arc::clone(cancelled)))?
                } else {
                    storage::discover_listing(&source.path, Arc::clone(cancelled), || {
                        #[cfg(test)]
                        if let Some(hook) = after_first_row.take() {
                            hook();
                        }
                    })?
                };
                let entries = sessions
                    .into_iter()
                    .map(|session| {
                        let id = opencode_reference(&session.id);
                        let locator = SessionLocator::OpenCode {
                            database: source.path.clone(),
                            native_id: session.id.clone(),
                        };
                        SessionFile {
                            git_branch: None,
                            git_branches: Vec::new(),
                            first_prompt: session.first_prompt,
                            fallback_id: (session.title_is_fallback
                                || session.title.trim().is_empty())
                            .then(|| id.clone()),
                            id,
                            path: String::new(),
                            file_name: String::new(),
                            display_name: session.title.chars().take(160).collect(),
                            working_directory: Some(session.directory),
                            started_at: DateTime::<Utc>::from_timestamp_millis(
                                session.created_at_ms,
                            ),
                            last_activity_at: None,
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
                            opencode: Some(super::OpenCodeListing {
                                instance,
                                revision,
                                first_listed: revision,
                                prompt_read: false,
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
        Ok(failed)
    }
}

fn scan_claude(
    sources: &mut [ClaudeCodeSource],
    cancelled: &AtomicBool,
) -> Result<bool, ScanError> {
    let mut failed = false;
    for source in sources {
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
        match source.discover(cancelled) {
            Ok(entries) => source.last_good = entries,
            Err(DiscoveryError::Cancelled) => return Err(ScanError::Cancelled),
            Err(_) => failed = true,
        }
    }
    Ok(failed)
}

fn scan_vscode(
    sources: &mut [VsCodeCopilotSource],
    cancelled: &AtomicBool,
) -> Result<bool, ScanError> {
    let mut failed = false;
    for source in sources {
        if cancelled.load(Ordering::Acquire) {
            return Err(ScanError::Cancelled);
        }
        match source.discover(cancelled) {
            Ok(entries) => source.last_good = entries,
            Err(DiscoveryError::Cancelled) => return Err(ScanError::Cancelled),
            Err(_) => failed = true,
        }
    }
    Ok(failed)
}

fn scan_codex(sources: &mut [CodexSource], cancelled: &AtomicBool) -> Result<bool, ScanError> {
    let mut failed = false;
    for source in sources {
        if cancelled.load(Ordering::Acquire) {
            return Err(ScanError::Cancelled);
        }
        match source.discover(cancelled) {
            Ok(entries) => source.last_good = entries,
            Err(DiscoveryError::Cancelled) => return Err(ScanError::Cancelled),
            Err(_) => failed = true,
        }
    }
    Ok(failed)
}

fn scan_copilot(sources: &mut [CopilotSource], cancelled: &AtomicBool) -> Result<bool, ScanError> {
    let mut failed = false;
    for source in sources {
        if cancelled.load(Ordering::Acquire) {
            return Err(ScanError::Cancelled);
        }
        match source.discover(cancelled) {
            Ok(entries) => source.last_good = entries,
            Err(DiscoveryError::Cancelled) => return Err(ScanError::Cancelled),
            Err(_) => failed = true,
        }
    }
    Ok(failed)
}

impl MixedScanner {
    fn aggregate(&self, state: &DiscoveryState, failed: bool) -> Vec<SessionFile> {
        // A successful scan clears a transient read failure without reinstalling healthy watchers.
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
                entry.forked_from_reference =
                    listed_fork_parent(&entry.id, parent, &claude_ids, &redirects);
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
        // Codex can list both copies while moving a session into `archived_sessions`.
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
                entry.forked_from_reference =
                    listed_fork_parent(&entry.id, parent, &codex_ids, &history_redirects);
            }
            entry
        }));
        // A copy in another Copilot home can have the same session reference.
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
        entries
    }
}

fn listed_fork_parent<'a>(
    fork: &str,
    mut parent: &'a str,
    listed: &HashSet<String>,
    redirects: &HashMap<&str, &'a str>,
) -> Option<String> {
    let mut seen = HashSet::from([fork]);
    while seen.insert(parent) {
        if listed.contains(parent) {
            return Some(parent.to_owned());
        }
        parent = redirects.get(parent)?;
    }
    None
}
