use super::{private_options, Config, Failure, Id, Identity, Inventory};
use crate::{
    claude_code, codex, copilot,
    domain::{Harness, SourceError},
    opencode::storage,
    server,
    source::{self, FileLocator, FileReader, LoadError, LoadedSession},
    vscode_copilot,
};
use rusqlite::{
    backup::{Backup, StepResult},
    Connection, OpenFlags,
};
use serde_json::{json, Value};
use std::{
    collections::{BTreeMap, HashMap, HashSet},
    fs::{self, File, Metadata},
    io::{self, BufRead, BufReader, Read, Seek, SeekFrom},
    path::{Component, Path, PathBuf},
    process::{Command, Stdio},
    time::Duration,
};

const MAX_FILE_BYTES: u64 = 256 * 1024 * 1024;
const MAX_LINE_BYTES: u64 = 32 * 1024 * 1024;

pub(super) struct SessionSource {
    pub id: Id,
    pub related: Vec<String>,
    pub pi_paths: Vec<Id>,
    pub pi_plain_outputs: HashMap<String, Option<String>>,
}

#[derive(Default)]
struct Facts {
    related: Vec<String>,
    pi_parent: Option<PathBuf>,
    pi_plain_outputs: HashMap<String, Option<String>>,
}

#[derive(Clone)]
struct Database {
    private_path: PathBuf,
    id: Id,
}

pub(super) enum Locator {
    File(FileLocator),
    Database {
        original: PathBuf,
        native_id: String,
        parent: Option<String>,
    },
}

impl Locator {
    fn path(&self) -> &Path {
        match self {
            Self::File(file) => &file.path,
            Self::Database { original, .. } => original,
        }
    }

    fn harness(&self) -> Harness {
        match self {
            Self::File(file) => source::SessionLocator::File(file.clone()).harness(),
            Self::Database { .. } => Harness::OpenCode,
        }
    }

    fn native_id(&self) -> &str {
        match self {
            Self::File(_) => "",
            Self::Database { native_id, .. } => native_id,
        }
    }
}

pub(super) struct Snapshots<'a> {
    work: &'a Path,
    key: &'a Identity,
    databases: HashMap<(Harness, PathBuf), Result<Database, Failure>>,
    pi_aliases: HashMap<PathBuf, Vec<PathBuf>>,
    vscode_roots: Vec<PathBuf>,
    vscode_companions: HashSet<PathBuf>,
}

impl<'a> Snapshots<'a> {
    pub fn new(work: &'a Path, key: &'a Identity) -> Self {
        Self {
            work,
            key,
            databases: HashMap::new(),
            pi_aliases: HashMap::new(),
            vscode_roots: Vec::new(),
            vscode_companions: HashSet::new(),
        }
    }

    pub fn discover(&mut self, config: &Config, manifest: &mut Inventory) -> Vec<Locator> {
        let default;
        let roots = if let Some(selected) = &config.source_roots {
            selected
        } else {
            default = default_roots();
            &default
        };
        let mut locators = Vec::new();
        let mut selected_pi_aliases = Vec::new();
        for harness in Harness::ALL {
            if harness == Harness::Pi && config.source_roots.is_none() {
                // The production catalogue handles Pi and bb settings and source locations.
                match server::discover_harness_sources(empty_source_args(), Some("pi")) {
                    Ok(entries) => {
                        if entries.is_empty() {
                            manifest.exclude(harness, "catalogueEmptyOrDegraded");
                        }
                        for entry in entries {
                            if let source::SessionLocator::File(file) = entry.source_locator() {
                                locators.push(Locator::File(file.clone()));
                            }
                        }
                    }
                    Err(_) => manifest.exclude(harness, "catalogueUnavailable"),
                }
                // Listing filters are useful in the UI, but hide malformed or unrecognised
                // sessions. Also enumerate the configured directories before loading snapshots.
            }
            let Some(paths) = roots.get(harness.as_str()) else {
                continue;
            };
            let mut seen = HashSet::new();
            for path in paths {
                let canonical = fs::canonicalize(path);
                if let (true, Ok(resolved)) = (
                    harness == Harness::Pi && config.source_roots.is_some(),
                    &canonical,
                ) {
                    if path != resolved {
                        selected_pi_aliases.push((path.clone(), resolved.clone()));
                    }
                }
                match canonical {
                    Ok(path) if seen.insert(path.clone()) => {
                        let root_id = self.key.id(
                            "source-root",
                            &[
                                harness.as_str().as_bytes(),
                                path.as_os_str().as_encoded_bytes(),
                            ],
                        );
                        let before = locators.len();
                        if harness == Harness::OpenCode {
                            self.discover_database(&path, manifest, &mut locators);
                        } else if harness == Harness::VsCodeCopilot
                            && path.is_file()
                            && path
                                .file_name()
                                .is_some_and(|name| name == "agent-traces.db")
                        {
                            self.vscode_companions.insert(path.clone());
                            manifest.source(harness, "traceDatabaseSelected");
                        } else {
                            if harness == Harness::VsCodeCopilot && path.is_dir() {
                                self.vscode_roots.push(path.clone());
                            }
                            match file_locators(harness, &path) {
                                Ok(files) => {
                                    if files.is_empty() {
                                        manifest.exclude(harness, "noCandidateFiles");
                                    }
                                    locators.extend(files.into_iter().map(Locator::File));
                                }
                                Err(code) => manifest.exclude(harness, code),
                            }
                        }
                        manifest.provenance.push(json!({
                            "harness": harness, "rootId": root_id.to_hex().as_str(),
                            "discoveredSessions": locators.len() - before,
                        }));
                    }
                    Ok(_) => (),
                    Err(error)
                        if config.source_roots.is_none()
                            && error.kind() == io::ErrorKind::NotFound =>
                    {
                        manifest.source(harness, "defaultRootAbsent");
                    }
                    Err(_) => manifest.exclude(harness, "sourceRootUnavailable"),
                }
            }
        }
        let mut seen = HashSet::new();
        locators.retain(|locator| {
            seen.insert((
                locator.harness(),
                locator.path().to_owned(),
                locator.native_id().to_owned(),
            ))
        });
        // Bind aliases only to files admitted by discovery. In particular, never resolve
        // a path found in a transcript, or bind a link inside a selected directory that
        // the Pi file discovery did not admit.
        for locator in &locators {
            if locator.harness() != Harness::Pi {
                continue;
            }
            for (selected, canonical) in &selected_pi_aliases {
                if let Ok(suffix) = locator.path().strip_prefix(canonical) {
                    let alias = if suffix.as_os_str().is_empty() {
                        selected.clone()
                    } else {
                        selected.join(suffix)
                    };
                    self.pi_aliases
                        .entry(alias)
                        .or_default()
                        .push(locator.path().to_owned());
                }
            }
        }
        // Apply the limit before opening individual transcript files. Database catalogues are
        // enumerated against their backups first so sampling cannot refer to changed rows.
        locators.sort_by_cached_key(|locator| {
            sample_rank(
                config.seed,
                locator.harness(),
                locator.path(),
                locator.native_id(),
            )
        });
        for (index, locator) in locators.iter().enumerate() {
            manifest.source(locator.harness(), "discovered");
            if config.max_sessions.is_some_and(|max| index >= max) {
                manifest.exclude(locator.harness(), "outsideSessionLimit");
            }
        }
        locators.truncate(config.max_sessions.unwrap_or(locators.len()));
        locators
    }

    fn discover_database(
        &mut self,
        path: &Path,
        manifest: &mut Inventory,
        locators: &mut Vec<Locator>,
    ) {
        let harness = Harness::OpenCode;
        if !path.is_file() {
            manifest.exclude(harness, "expectedDatabaseFile");
            return;
        }
        let database = match self.database(path, harness, manifest) {
            Ok(database) => database,
            Err(code) => {
                manifest.exclude(harness, code);
                return;
            }
        };
        match storage::discover(&database.private_path, None) {
            Ok(sessions) => {
                if sessions.is_empty() {
                    manifest.exclude(harness, "noRecognisedDatabaseSessions");
                }
                locators.extend(sessions.into_iter().map(|session| Locator::Database {
                    original: path.to_owned(),
                    native_id: session.id,
                    parent: session.parent_id,
                }));
            }
            Err(error) => manifest.exclude(harness, storage_reason(&error)),
        }
    }

    fn database(
        &mut self,
        path: &Path,
        harness: Harness,
        manifest: &mut Inventory,
    ) -> Result<Database, Failure> {
        let key = (harness, path.to_owned());
        if let Some(result) = self.databases.get(&key) {
            return result.clone();
        }
        let id = self.key.id(
            "database",
            &[
                harness.as_str().as_bytes(),
                path.as_os_str().as_encoded_bytes(),
            ],
        );
        let dir = self.work.join(id.to_hex().as_str());
        let private_path = if harness == Harness::VsCodeCopilot {
            dir.join("globalStorage/github.copilot-chat/agent-traces.db")
        } else {
            dir.join("session.db")
        };
        let result = (|| {
            fs::create_dir_all(private_path.parent().ok_or("databaseSnapshotUnavailable")?)
                .map_err(|_| "databaseSnapshotUnavailable")?;
            backup_database(path, &private_path)?;
            let (digest, bytes) = file_hash(&private_path)?;
            manifest.provenance.push(json!({
                "harness": harness, "snapshotId": id.to_hex().as_str(),
                "kind": "sqliteBackup", "blake3": digest.to_hex().as_str(), "bytes": bytes,
            }));
            Ok(Database { private_path, id })
        })();
        self.databases.insert(key, result.clone());
        result
    }

    pub fn load(
        &mut self,
        locator: Locator,
        manifest: &mut Inventory,
    ) -> Option<(LoadedSession, SessionSource)> {
        let harness = locator.harness();
        let result = match locator {
            Locator::File(file) => self.load_file(file, manifest),
            Locator::Database {
                original,
                native_id,
                parent,
            } => (|| {
                let database = self.database(&original, harness, manifest)?;
                let loaded = source::load(
                    &source::SessionLocator::OpenCode {
                        database: database.private_path,
                        native_id,
                    },
                    None,
                )
                .map_err(|error| load_reason(&error))?;
                Ok((
                    loaded,
                    SessionSource {
                        id: database.id,
                        related: parent.into_iter().collect(),
                        pi_paths: Vec::new(),
                        pi_plain_outputs: HashMap::new(),
                    },
                ))
            })(),
        };
        match result {
            Ok((loaded, source)) => {
                manifest.source(harness, "loaded");
                let counters = manifest.sources.entry(harness.as_str()).or_default();
                *counters.entry("records".into()).or_default() += loaded.stats.records;
                *counters.entry("selectedRecords".into()).or_default() +=
                    loaded.stats.selected_records;
                Some((loaded, source))
            }
            Err(code) => {
                manifest.exclude(harness, code);
                None
            }
        }
    }

    fn load_file(
        &mut self,
        file: FileLocator,
        manifest: &mut Inventory,
    ) -> Result<(LoadedSession, SessionSource), Failure> {
        let harness = source::SessionLocator::File(file.clone()).harness();
        let id = self.key.id(
            "file",
            &[
                harness.as_str().as_bytes(),
                file.path.as_os_str().as_encoded_bytes(),
            ],
        );
        let dir = tempfile::tempdir_in(self.work).map_err(|_| "privateWorkUnavailable")?;
        let mut target_dir = dir.path().to_owned();
        let mut trace_id = None;
        if file.reader == FileReader::VsCodeCopilot {
            match self
                .authorised_trace(&file.path)
                .and_then(|trace| self.database(&trace, harness, manifest))
            {
                Ok(snapshot) => {
                    trace_id = Some(snapshot.id);
                    target_dir = self
                        .work
                        .join(snapshot.id.to_hex().as_str())
                        .join("globalStorage/emptyWindowChatSessions");
                }
                Err(code) => {
                    manifest.exclude(harness, code);
                    manifest.source(harness, "tracesNotUsed");
                }
            }
        }
        fs::create_dir_all(&target_dir).map_err(|_| "privateWorkUnavailable")?;
        // Preserve only the extension that determines decompression. Reconstructors do not
        // need the original local filename or the working-directory display metadata.
        let compressed = file.reader == FileReader::Codex && codex::is_compressed(&file.path);
        let private_path = target_dir.join(format!(
            "{}{}",
            id.to_hex(),
            if compressed { ".jsonl.zst" } else { ".jsonl" }
        ));
        let clipped = stable_copy(&file.path, &private_path, compressed)?;
        if clipped {
            manifest.exclude(harness, "unfinishedTailExcluded");
        }
        let (digest, bytes) = file_hash(&private_path)?;
        let pos = manifest.provenance.len();
        manifest.provenance.push(json!({
            "harness": harness, "snapshotId": id.to_hex().as_str(),
            "kind": if compressed { "compressedFile" } else { "filePrefix" },
            "blake3": digest.to_hex().as_str(), "bytes": bytes,
            "traceSnapshotId": trace_id.map(|hash| hash.to_hex().to_string()),
        }));
        let facts = inspect_jsonl(&private_path, file.reader)?;
        let loaded = source::load_file(&FileLocator {
            path: private_path.clone(),
            reader: file.reader,
        })
        .map_err(|error| load_reason(&error));
        if !private_path.starts_with(dir.path()) {
            fs::remove_file(private_path).map_err(|_| "privateCleanupFailed")?;
        }
        let loaded = loaded?;
        manifest.provenance[pos]["records"] = json!(loaded.stats.records);
        manifest.provenance[pos]["selectedRecords"] = json!(loaded.stats.selected_records);
        let pi_paths = if harness == Harness::Pi {
            // Match only paths that have their own selected transcript. The witness for an
            // absent parent is still shared by its children; it never opens that path.
            let mut paths = vec![file.path.clone()];
            if let Some(parent) = facts.pi_parent {
                let parent = if parent.is_absolute() {
                    parent
                } else {
                    file.path
                        .parent()
                        .ok_or("fileSnapshotUnavailable")?
                        .join(parent)
                };
                if let Some(admitted) = self.pi_aliases.get(&parent) {
                    paths.extend(admitted.iter().cloned());
                }
                paths.push(parent);
            }
            paths
                .into_iter()
                .map(|path| {
                    self.key.id(
                        "pi-lineage-path",
                        &[lexical_path(&path).as_os_str().as_encoded_bytes()],
                    )
                })
                .collect()
        } else {
            Vec::new()
        };
        Ok((
            loaded,
            SessionSource {
                id,
                related: facts.related,
                pi_paths,
                pi_plain_outputs: facts.pi_plain_outputs,
            },
        ))
    }

    fn authorised_trace(&self, session: &Path) -> Result<PathBuf, Failure> {
        let candidate =
            vscode_copilot::traces::database_for(session).ok_or("traceDatabaseLocationUnknown")?;
        let selected = |path: &Path| {
            self.vscode_companions.contains(path)
                || self.vscode_roots.iter().any(|root| path.starts_with(root))
        };
        if !selected(&candidate) {
            return Err("traceDatabaseNotAuthorised");
        }
        let canonical = fs::canonicalize(&candidate).map_err(|error| match error.kind() {
            io::ErrorKind::NotFound => "traceDatabaseAbsent",
            _ => "traceDatabaseUnavailable",
        })?;
        if !selected(&canonical) {
            return Err("traceDatabaseNotAuthorised");
        }
        // SQLite also opens these recognised companion names. Do not let a trace database
        // inside a selected root follow a sidecar link outside it.
        if !database_paths_are_regular(&canonical) {
            return Err("traceDatabaseUnsafeSidecar");
        }
        Ok(canonical)
    }
}

pub(super) fn sample_rank(seed: u64, harness: Harness, path: &Path, native: &str) -> [u8; 32] {
    let mut hash = blake3::Hasher::new();
    for field in [
        &seed.to_le_bytes()[..],
        harness.as_str().as_bytes(),
        path.as_os_str().as_encoded_bytes(),
        native.as_bytes(),
    ] {
        hash.update(&(field.len() as u64).to_le_bytes());
        hash.update(field);
    }
    *hash.finalize().as_bytes()
}

fn lexical_path(path: &Path) -> PathBuf {
    let mut out = PathBuf::new();
    for component in path.components() {
        match component {
            Component::CurDir => (),
            Component::ParentDir => {
                out.pop();
            }
            _ => out.push(component.as_os_str()),
        }
    }
    out
}

fn empty_source_args() -> server::SourceArgs {
    server::SourceArgs {
        pi_root: vec![],
        no_default_sources: false,
        session_root: Vec::new(),
        opencode_db: vec![],
        claude_root: vec![],
        vscode_user_dir: vec![],
        codex_home: vec![],
        copilot_home: vec![],
    }
}

fn default_roots() -> BTreeMap<String, Vec<PathBuf>> {
    let Some(home) = std::env::home_dir() else {
        return BTreeMap::new();
    };
    let env = |name| {
        std::env::var_os(name)
            .map(PathBuf::from)
            .filter(|path| path.is_absolute())
    };
    let data = env("XDG_DATA_HOME").unwrap_or_else(|| home.join(".local/share"));
    let vscode = if cfg!(target_os = "macos") {
        home.join("Library/Application Support")
    } else if cfg!(windows) {
        env("APPDATA").unwrap_or_else(|| home.join("AppData/Roaming"))
    } else {
        env("XDG_CONFIG_HOME").unwrap_or_else(|| home.join(".config"))
    };
    let agent = env("PI_CODING_AGENT_DIR").unwrap_or_else(|| home.join(".pi/agent"));
    let setting = fs::read(agent.join("settings.json"))
        .ok()
        .and_then(|bytes| serde_json::from_slice::<Value>(&bytes).ok())
        .and_then(|settings| {
            let value = settings.get("sessionDir")?.as_str()?;
            if let Some(rest) = value.strip_prefix("~/") {
                return Some(home.join(rest));
            }
            let path = PathBuf::from(value);
            path.is_absolute().then_some(path)
        });
    let pi = env("PI_CODING_AGENT_SESSION_DIR")
        .into_iter()
        .chain(setting)
        .chain([
            agent.join("sessions"),
            env("BB_PI_BRIDGE_SESSION_DIR")
                .unwrap_or_else(|| home.join(".bb/plugins/provider-pi/bridge-data/sessions")),
            home.join(".bb/pi-bridge-sessions"),
        ])
        .collect();
    BTreeMap::from([
        ("pi".into(), pi),
        (
            "opencode".into(),
            ["opencode.db", "opencode-stable.db"]
                .map(|name| data.join("opencode").join(name))
                .to_vec(),
        ),
        (
            "claude-code".into(),
            vec![env("CLAUDE_CONFIG_DIR")
                .unwrap_or_else(|| home.join(".claude"))
                .join("projects")],
        ),
        (
            "codex".into(),
            vec![env("CODEX_HOME").unwrap_or_else(|| home.join(".codex"))],
        ),
        (
            "copilot".into(),
            vec![env("COPILOT_HOME").unwrap_or_else(|| home.join(".copilot"))],
        ),
        (
            "vscode-copilot".into(),
            ["Code", "Code - Insiders"]
                .map(|name| vscode.join(name).join("User"))
                .to_vec(),
        ),
    ])
}

fn file_locators(harness: Harness, path: &Path) -> Result<Vec<FileLocator>, Failure> {
    use claude_code::FileKind;
    let file = |path, reader| FileLocator { path, reader };
    if path.is_file() {
        let reader = match harness {
            Harness::Pi => FileReader::Pi,
            Harness::ClaudeCode => FileReader::ClaudeCode(
                if path
                    .parent()
                    .and_then(Path::file_name)
                    .is_some_and(|name| name == "subagents")
                {
                    FileKind::Subagent
                } else {
                    FileKind::Main
                },
            ),
            Harness::Codex => FileReader::Codex,
            Harness::Copilot => FileReader::Copilot,
            Harness::VsCodeCopilot => FileReader::VsCodeCopilot,
            _ => return Err("unsupportedSource"),
        };
        return Ok(vec![file(path.to_owned(), reader)]);
    }
    if !path.is_dir() {
        return Err("invalidSourceRoot");
    }
    match harness {
        Harness::Pi => {
            let mut stack = vec![path.to_owned()];
            let mut files = Vec::new();
            while let Some(dir) = stack.pop() {
                for entry in fs::read_dir(dir).map_err(|_| "fileDiscoveryFailed")? {
                    let entry = entry.map_err(|_| "fileDiscoveryFailed")?;
                    let kind = entry.file_type().map_err(|_| "fileDiscoveryFailed")?;
                    if kind.is_dir() {
                        stack.push(entry.path());
                    } else if kind.is_file()
                        && entry.path().extension().is_some_and(|ext| ext == "jsonl")
                    {
                        files.push(file(entry.path(), FileReader::Pi));
                    }
                }
            }
            Ok(files)
        }
        Harness::ClaudeCode => claude_code::discovery::find_files(path, None).map(|files| {
            files
                .into_iter()
                .map(|f| file(f.path, FileReader::ClaudeCode(f.kind)))
                .collect()
        }),
        Harness::Codex => codex::discovery::find_files(path, None).map(|files| {
            files
                .into_iter()
                .map(|f| file(f.path, FileReader::Codex))
                .collect()
        }),
        Harness::Copilot => copilot::discovery::find_files(path, None).map(|files| {
            files
                .into_iter()
                .map(|f| file(f.path, FileReader::Copilot))
                .collect()
        }),
        Harness::VsCodeCopilot => vscode_copilot::discovery::find_files(path, None).map(|files| {
            files
                .into_iter()
                .map(|f| file(f.path, FileReader::VsCodeCopilot))
                .collect()
        }),
        _ => return Err("unsupportedSource"),
    }
    .map_err(|_| "fileDiscoveryFailed")
}

fn stamp_equal(a: &Metadata, b: &Metadata) -> bool {
    #[cfg(unix)]
    {
        use std::os::unix::fs::MetadataExt;
        if (a.dev(), a.ino(), a.ctime(), a.ctime_nsec())
            != (b.dev(), b.ino(), b.ctime(), b.ctime_nsec())
        {
            return false;
        }
    }
    a.is_file()
        && b.is_file()
        && a.len() == b.len()
        && a.modified()
            .is_ok_and(|mtime| Some(mtime) == b.modified().ok())
}

pub(super) fn stable_copy(source: &Path, target: &Path, compressed: bool) -> Result<bool, Failure> {
    for _ in 0..3 {
        let before = fs::symlink_metadata(source).map_err(|_| "fileSnapshotUnavailable")?;
        if !before.is_file() {
            return Err("fileSnapshotUnavailable");
        }
        if before.len() > MAX_FILE_BYTES {
            return Err("fileSnapshotTooLarge");
        }
        let input = File::open(source).map_err(|_| "fileSnapshotUnavailable")?;
        let opened = input.metadata().map_err(|_| "fileSnapshotUnavailable")?;
        if !stamp_equal(&before, &opened) {
            continue;
        }
        let mut output = private_options()
            .create(true)
            .truncate(true)
            .open(target)
            .map_err(|_| "fileSnapshotUnavailable")?;
        let mut bounded = (&input).take(before.len());
        let copied = io::copy(&mut bounded, &mut output).map_err(|_| "fileSnapshotUnavailable")?;
        let after = fs::symlink_metadata(source).map_err(|_| "fileSnapshotUnavailable")?;
        let after_open = input.metadata().map_err(|_| "fileSnapshotUnavailable")?;
        if copied != before.len()
            || !stamp_equal(&before, &after)
            || !stamp_equal(&before, &after_open)
        {
            continue;
        }
        if compressed {
            return Ok(false);
        }
        return clip_tail(&mut output, copied).map_err(|_| "fileSnapshotUnavailable");
    }
    Err("fileChangedDuringSnapshot")
}

fn clip_tail(file: &mut File, len: u64) -> io::Result<bool> {
    if len == 0 {
        return Ok(false);
    }
    // Preserve a valid final JSON object without a newline. Trim only an unfinished tail.
    let mut buffer = [0; 8192];
    let mut end = len;
    let prefix = loop {
        let start = end.saturating_sub(buffer.len() as u64);
        let size = (end - start) as usize;
        file.seek(SeekFrom::Start(start))?;
        file.read_exact(&mut buffer[..size])?;
        if let Some(i) = buffer[..size].iter().rposition(|byte| *byte == b'\n') {
            break start + i as u64 + 1;
        }
        if start == 0 {
            break 0;
        }
        end = start;
    };
    if prefix == len || len - prefix > MAX_LINE_BYTES {
        return Ok(false);
    }
    file.seek(SeekFrom::Start(prefix))?;
    let mut tail = Vec::new();
    file.take(len - prefix).read_to_end(&mut tail)?;
    if serde_json::from_slice::<Value>(&tail).is_ok_and(|value| value.is_object()) {
        return Ok(false);
    }
    file.set_len(prefix)?;
    Ok(true)
}

fn inspect_jsonl(path: &Path, reader: FileReader) -> Result<Facts, Failure> {
    let mut input: Box<dyn BufRead> = if reader == FileReader::Codex {
        codex::open_text(path).map_err(|_| "fileDecodeFailed")?
    } else {
        Box::new(BufReader::new(
            File::open(path).map_err(|_| "fileSnapshotUnavailable")?,
        ))
    };
    let mut total = 0;
    let mut related = HashSet::new();
    let mut pi_plain_outputs = HashMap::new();
    let mut pi_parent = None;
    let mut line = Vec::new();
    loop {
        line.clear();
        let size = (&mut input)
            .take(MAX_LINE_BYTES + 1)
            .read_until(b'\n', &mut line)
            .map_err(|_| "fileDecodeFailed")? as u64;
        if size == 0 {
            break;
        }
        total += size;
        if total > MAX_FILE_BYTES || size > MAX_LINE_BYTES {
            return Err("decodedFileTooLarge");
        }
        if line.iter().all(u8::is_ascii_whitespace) {
            continue;
        }
        let value: Value = serde_json::from_slice::<Value>(&line)
            .ok()
            .filter(Value::is_object)
            .ok_or("malformedSourceRecord")?;
        match reader {
            // Highwater's Pi reader does not enforce a version. Do not assume a future
            // unrecognised format preserves active-branch or accounting semantics.
            FileReader::Pi
                if value["type"].as_str() == Some("session")
                    && value.get("version").is_some()
                    && !matches!(value["version"].as_u64(), Some(1..=3)) =>
            {
                return Err("unsupportedPiSchemaVersion");
            }
            FileReader::Pi if value["type"].as_str() == Some("session") && pi_parent.is_none() => {
                pi_parent = value["parentSession"]
                    .as_str()
                    .filter(|path| !path.is_empty())
                    .map(PathBuf::from);
            }
            FileReader::Pi
                if value["type"].as_str() == Some("message")
                    && value["message"]["role"].as_str() == Some("assistant") =>
            {
                if let Some(id) = value["id"].as_str() {
                    let content = &value["message"]["content"];
                    let text = content
                        .as_str()
                        .or_else(|| match content.as_array()?.as_slice() {
                            [block] if block["type"].as_str() == Some("text") => {
                                block["text"].as_str()
                            }
                            _ => None,
                        });
                    // Require an unambiguous record ID. Only reconstructed calls on the
                    // selected branch may use these raw text blocks as response evidence.
                    pi_plain_outputs
                        .entry(id.to_owned())
                        .and_modify(|entry| *entry = None)
                        .or_insert_with(|| text.map(str::to_owned));
                }
            }
            FileReader::ClaudeCode(kind) => {
                if let Some(id) = value
                    .pointer("/forkedFrom/sessionId")
                    .and_then(Value::as_str)
                {
                    related.insert(id.to_owned());
                }
                // Sidechains use the main transcript's session ID.
                if kind == claude_code::FileKind::Subagent
                    || value["isSidechain"].as_bool() == Some(true)
                {
                    if let Some(id) = value["sessionId"].as_str() {
                        related.insert(id.to_owned());
                    }
                }
            }
            FileReader::Codex if value["type"].as_str() == Some("session_meta") => {
                for pointer in [
                    "/payload/forked_from_id",
                    "/payload/parent_thread_id",
                    "/payload/source/subagent/thread_spawn/parent_thread_id",
                ] {
                    if let Some(id) = value.pointer(pointer).and_then(Value::as_str) {
                        related.insert(id.to_owned());
                    }
                }
            }
            _ => (),
        }
    }
    if total == 0 {
        return Err("emptySnapshot");
    }
    let mut related: Vec<_> = related.into_iter().collect();
    related.sort();
    Ok(Facts {
        related,
        pi_parent,
        pi_plain_outputs,
    })
}

const BACKUP_TEST: &str = "analysis::tokenizer_bench_export::snapshots::sqlite_backup_helper";
const BACKUP_SOURCE: &str = "HIGHWATER_BENCH_SQLITE_SOURCE";
const BACKUP_TARGET: &str = "HIGHWATER_BENCH_SQLITE_TARGET";
const BACKUP_GUARD: &str = "HIGHWATER_BENCH_SQLITE_GUARD";

fn database_paths_are_regular(source: &Path) -> bool {
    fs::symlink_metadata(source).is_ok_and(|meta| meta.is_file())
        && ["-wal", "-shm", "-journal"].into_iter().all(|suffix| {
            let mut name = source.as_os_str().to_owned();
            name.push(suffix);
            match fs::symlink_metadata(name) {
                Ok(meta) => meta.is_file(),
                Err(error) => error.kind() == io::ErrorKind::NotFound,
            }
        })
}

pub(super) fn backup_database(source: &Path, target: &Path) -> Result<(), Failure> {
    if !source.is_absolute() || !database_paths_are_regular(source) {
        return Err("databaseUnsafeSourcePath");
    }
    let workspace = fs::canonicalize(target.parent().ok_or("databaseSnapshotUnavailable")?)
        .map_err(|_| "databaseSnapshotUnavailable")?;
    let mut builder = tempfile::Builder::new();
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        builder.permissions(fs::Permissions::from_mode(0o700));
    }
    let protected = builder
        .tempdir_in(&workspace)
        .map_err(|_| "databaseSnapshotUnavailable")?;
    let guard =
        tempfile::NamedTempFile::new_in(&workspace).map_err(|_| "databaseSnapshotUnavailable")?;
    let staged = protected.path().join("snapshot.db");
    if source.starts_with(protected.path()) {
        return Err("databaseUnsafeSourcePath");
    }
    let binary = std::env::current_exe().map_err(|_| "databaseSandboxUnavailable")?;
    let mut command = sandbox_command(protected.path())?;
    let status = command
        .arg(binary)
        .args([BACKUP_TEST, "--ignored", "--exact"])
        .env_clear()
        .env(BACKUP_SOURCE, source)
        .env(BACKUP_TARGET, &staged)
        .env(BACKUP_GUARD, guard.path())
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .status()
        .map_err(|_| "databaseSandboxUnavailable")?;
    if !status.success() || !staged.is_file() {
        return Err("databaseReadOnlySnapshotUnavailable");
    }
    // A private hard link publishes the completed backup without replacing another file.
    fs::hard_link(staged, target).map_err(|_| "databaseSnapshotUnavailable")
}

#[cfg(target_os = "macos")]
pub(super) fn sandbox_command(write_dir: &Path) -> Result<Command, Failure> {
    let sandbox = Path::new("/usr/bin/sandbox-exec");
    if !sandbox.is_file() {
        return Err("databaseSandboxUnavailable");
    }
    let path = write_dir
        .to_str()
        .filter(|path| !path.chars().any(char::is_control))
        .ok_or("databaseSandboxUnavailable")?;
    let path = serde_json::to_string(path).map_err(|_| "databaseSandboxUnavailable")?;
    let profile = format!("(version 1) (allow default) (deny network*) (deny file-write* (require-not (subpath {path})))");
    let mut command = Command::new(sandbox);
    command.args(["-p", &profile]);
    Ok(command)
}

#[cfg(target_os = "linux")]
pub(super) fn sandbox_command(write_dir: &Path) -> Result<Command, Failure> {
    let path = ["/usr/bin/bwrap", "/bin/bwrap"]
        .into_iter()
        .find(|path| Path::new(path).is_file())
        .ok_or("databaseSandboxUnavailable")?;
    let mut command = Command::new(path);
    command
        .args([
            "--die-with-parent",
            "--unshare-all",
            "--ro-bind",
            "/",
            "/",
            "--dev",
            "/dev",
            "--proc",
            "/proc",
            "--bind",
        ])
        .arg(write_dir)
        .arg(write_dir)
        .arg("--");
    Ok(command)
}

#[cfg(not(any(target_os = "macos", target_os = "linux")))]
pub(super) fn sandbox_command(_: &Path) -> Result<Command, Failure> {
    Err("databaseSandboxUnavailable")
}

#[test]
#[ignore = "internal sandboxed SQLite snapshot helper"]
fn sqlite_backup_helper() {
    let path = |var| {
        std::env::var_os(var)
            .map(PathBuf::from)
            .filter(|path| path.is_absolute())
            .expect("missing backup helper input")
    };
    let source = path(BACKUP_SOURCE);
    let target = path(BACKUP_TARGET);
    let guard = path(BACKUP_GUARD);
    // Probe only the launcher's private scratch file, never the source directory.
    // The guard must have owner write permission so a read-only mode cannot pass the probe.
    #[cfg(unix)]
    let owner_write_bit = {
        use std::os::unix::fs::PermissionsExt;
        fs::symlink_metadata(&guard).is_ok_and(|meta| meta.permissions().mode() & 0o200 != 0)
    };
    #[cfg(not(unix))]
    let owner_write_bit = false;
    let guarded = owner_write_bit
        && super::private_path(&guard, false).is_ok()
        && fs::OpenOptions::new().write(true).open(&guard).is_err()
        && File::open(&guard).is_ok();
    assert!(
        guarded && database_paths_are_regular(&source),
        "SQLite backup filesystem guard unavailable"
    );
    sqlite_backup(&source, &target).unwrap_or_else(|code| panic!("SQLite backup failed: {code}"));
}

fn sqlite_backup(source: &Path, target: &Path) -> Result<(), Failure> {
    let map = |_| "databaseSnapshotUnavailable";
    let source =
        Connection::open_with_flags(source, OpenFlags::SQLITE_OPEN_READ_ONLY).map_err(map)?;
    source.busy_timeout(Duration::from_secs(2)).map_err(map)?;
    private_options()
        .create_new(true)
        .open(target)
        .map_err(|_| "databaseSnapshotUnavailable")?;
    let mut target = Connection::open(target).map_err(map)?;
    let backup = Backup::new(&source, &mut target).map_err(map)?;
    // Copy all pages in one backup step for a consistent committed view, including WAL.
    match backup.step(-1).map_err(map)? {
        StepResult::Done => Ok(()),
        _ => Err("databaseSnapshotBusy"),
    }
}

fn file_hash(path: &Path) -> Result<(Id, u64), Failure> {
    let mut file = File::open(path).map_err(|_| "snapshotHashUnavailable")?;
    let mut hash = blake3::Hasher::new();
    let bytes = io::copy(&mut file, &mut hash).map_err(|_| "snapshotHashUnavailable")?;
    Ok((hash.finalize(), bytes))
}

fn storage_reason(error: &storage::StorageError) -> Failure {
    match error {
        storage::StorageError::BudgetExceeded => "databaseBudgetExceeded",
        storage::StorageError::UnsupportedLayout => "unsupportedDatabaseSchema",
        _ => "databaseReadFailed",
    }
}

fn load_reason(error: &LoadError) -> Failure {
    match error {
        LoadError::Storage(error) => storage_reason(error),
        LoadError::Replay(_) => "databaseReplayFailed",
        LoadError::Pi(error)
        | LoadError::ClaudeCode(error)
        | LoadError::VsCodeCopilot(error)
        | LoadError::Codex(error)
        | LoadError::Copilot(error) => match error {
            SourceError::Io(_) => "sourceReadFailed",
            SourceError::Json { .. } => "malformedSourceRecord",
            SourceError::UnsafeInteger { .. } => "sourceIntegerOutOfRange",
            _ => "unsupportedOrInvalidSourceStructure",
        },
    }
}
