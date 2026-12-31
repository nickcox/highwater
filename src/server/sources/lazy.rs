//! Inventory filenames first. Only a requested thread needs a listing or a SQLite lookup.
use super::*;
use crate::discovery::{FileStamp, ListedFile};
use crate::server::catalog::{self, PiFile, PiListingCache, SessionCatalog};
use std::io;

mod safe_file;
#[cfg(test)]
mod tests;
pub(in crate::server) use safe_file::open;

#[derive(Clone, Debug, PartialEq, Eq, Hash)]
pub(in crate::server) struct Target {
    harness: Harness,
    name: String,
}

// Older binaries ignore this option but reject --opencode-db in lazy mode.
// Only the environment host supplies these paths, never an HTTP request.
pub(in crate::server) fn host_databases() -> Result<Vec<PathBuf>, AppError> {
    let Some(value) = std::env::var_os("HIGHWATER_LAZY_OPENCODE_DBS") else {
        return Ok(Vec::new());
    };
    parse_databases(&value)
}

fn parse_databases(value: &std::ffi::OsStr) -> Result<Vec<PathBuf>, AppError> {
    let invalid = || AppError::Message("Invalid HIGHWATER_LAZY_OPENCODE_DBS".into());
    let paths: Vec<PathBuf> =
        serde_json::from_str(value.to_str().ok_or_else(invalid)?).map_err(|_| invalid())?;
    let mut databases = Vec::new();
    for path in paths {
        if !path.is_absolute() {
            return Err(invalid());
        }
        // Resolve the parent (including Windows path prefixes), not the file.
        // An inaccessible path fails only OpenCode lookups, not server startup.
        let path = match (
            path.parent().and_then(|p| p.canonicalize().ok()),
            path.file_name(),
        ) {
            (Some(parent), Some(name)) => parent.join(name),
            _ => path,
        };
        if !databases.contains(&path) {
            databases.push(path);
        }
    }
    Ok(databases)
}

fn uuid(id: &str) -> bool {
    id.len() == 36
        && id.bytes().enumerate().all(|(i, b)| {
            if matches!(i, 8 | 13 | 18 | 23) {
                b == b'-'
            } else {
                b.is_ascii_hexdigit()
            }
        })
}

impl Target {
    pub(in crate::server) fn new(harness: &str, id: &str) -> Option<Self> {
        if id.is_empty() || id.encode_utf16().count() > 256 || id.chars().any(char::is_control) {
            return None;
        }
        let (harness, name) = match harness {
            "pi" => {
                // The bridge replaces each non-ASCII UTF-16 code unit separately.
                let name = id
                    .encode_utf16()
                    .map(|unit| match char::from_u32(unit.into()) {
                        Some(c) if c.is_ascii_alphanumeric() || "._-".contains(c) => c,
                        _ => '_',
                    })
                    .collect();
                (Harness::Pi, name)
            }
            "claude-code" if !id.contains(['/', '\\']) && !matches!(id, "." | "..") => {
                (Harness::ClaudeCode, id.to_owned())
            }
            "opencode" => (Harness::OpenCode, id.to_owned()),
            "codex" if uuid(id) => (Harness::Codex, id.to_ascii_lowercase()),
            _ => return None,
        };
        Some(Self { harness, name })
    }

    pub(in crate::server) fn is_database(&self) -> bool {
        self.harness == Harness::OpenCode
    }

    fn filename(harness: Harness, filename: &str) -> Option<Self> {
        let name = if harness == Harness::Codex {
            let stem = filename
                .strip_suffix(".zst")
                .unwrap_or(filename)
                .strip_suffix(".jsonl")?;
            let suffix = stem.get(stem.len().checked_sub(37)?..)?.strip_prefix('-')?;
            if !stem.starts_with("rollout-") || !uuid(suffix) {
                return None;
            }
            suffix.to_ascii_lowercase()
        } else {
            filename.strip_suffix(".jsonl")?.to_owned()
        };
        Some(Self { harness, name })
    }

    fn of(entry: &SessionFile) -> Self {
        Self::filename(entry.harness, &entry.file_name).expect("indexed filename")
    }
}

enum Candidate {
    Pi(PiFile),
    Claude(TranscriptFile),
    Codex(codex_discovery::SessionFile),
}

impl Candidate {
    // A bb event can arrive before the watcher's debounce expires. Recheck just
    // this path rather than requesting a new walk on each append.
    fn restat(&mut self) -> Result<bool, AppError> {
        let path = self.file().path();
        let metadata = match fs::symlink_metadata(path) {
            Ok(metadata) => metadata,
            Err(e) if e.kind() == io::ErrorKind::NotFound => return Ok(false),
            Err(_) => return Err(AppError::CatalogRefreshUnavailable),
        };
        if !metadata.is_file() || !fs::canonicalize(path).is_ok_and(|actual| actual == path) {
            return Err(AppError::CatalogRefreshUnavailable);
        }
        let (stamp, modified) = match self {
            Self::Pi(f) => (&mut f.stamp, &mut f.modified),
            Self::Claude(f) => (&mut f.stamp, &mut f.modified),
            Self::Codex(f) => (&mut f.stamp, &mut f.modified),
        };
        *stamp = FileStamp::of(&metadata);
        *modified = metadata.modified().ok();
        Ok(true)
    }

    fn file(&self) -> &dyn ListedFile {
        match self {
            Self::Pi(f) => f,
            Self::Claude(f) => f,
            Self::Codex(f) => f,
        }
    }
}

type Files = HashMap<Target, Vec<Candidate>>;

fn index<F: ListedFile>(
    files: &mut Files,
    harness: Harness,
    candidates: Vec<F>,
    wrap: impl Fn(F) -> Candidate,
) {
    for file in candidates {
        let Some(name) = file.path().file_name().and_then(|n| n.to_str()) else {
            continue;
        };
        if let Some(target) = Target::filename(harness, name) {
            files.entry(target).or_default().push(wrap(file));
        }
    }
}

#[derive(Default)]
struct Listings {
    pi: PiListingCache,
    claude: ListingCache,
    codex: CodexListingCache,
}

impl Listings {
    fn read_stable(
        &mut self,
        candidate: &mut Candidate,
        mut open: impl FnMut(&Path) -> io::Result<fs::File>,
    ) -> Result<Option<SessionFile>, AppError> {
        // An append can overlap a long listing read. Retry just this file with
        // its new cache key, without publishing the earlier listing.
        for _ in 0..3 {
            if !candidate.restat()? {
                return Ok(None);
            }
            let entry = self.read(candidate, &mut open)?;
            let file = candidate.file();
            if current(file.path(), file.stamp()) {
                return Ok(entry);
            }
        }
        Err(AppError::Shared(Arc::new(
            crate::server::error::FlightError::SourceChanged,
        )))
    }

    fn read(
        &mut self,
        candidate: &Candidate,
        open: impl FnOnce(&Path) -> io::Result<fs::File>,
    ) -> Result<Option<SessionFile>, AppError> {
        let unavailable = |_: io::Error| AppError::CatalogRefreshUnavailable;
        match candidate {
            Candidate::Pi(file) => catalog::pi_entry(file, &mut self.pi, open)
                .map_err(|_| AppError::CatalogRefreshUnavailable),
            Candidate::Claude(file) => Ok(self
                .claude
                .listing(file, |f| discovery::read_listing_from(f, open(&f.path)?))
                .map_err(unavailable)?
                .filter(|l| l.has_responses)
                .map(|l| claude_code_entry(file.clone(), l))),
            Candidate::Codex(file) => Ok(self
                .codex
                .listing(file, |f| {
                    codex_discovery::read_listing_from(f, open(&f.path)?)
                })
                .map_err(unavailable)?
                .filter(|l| l.has_responses)
                .map(|l| codex_entry(file.clone(), l, None))),
        }
    }
}

#[derive(Default)]
struct Inventory {
    files: Files,
    listings: Listings,
    // Keep only successful bindings, never misses. Deletion must not allow a different
    // filename to take over a previously issued reference.
    issued: HashMap<String, (Target, SessionLocator)>,
    incomplete: HashSet<Harness>,
    databases: HashMap<String, DatabaseBinding>,
    // On Windows each identity owns an open handle. Keep one per path, not per session.
    identities: HashMap<PathBuf, Arc<storage::FileIdentity>>,
}

struct DatabaseBinding {
    path: PathBuf,
    native_id: String,
    identity: std::sync::Weak<storage::FileIdentity>,
}

pub(in crate::server) struct Discovery {
    pi: Vec<PathBuf>,
    claude: Vec<PathBuf>,
    codex: Vec<PathBuf>,
    databases: Vec<PathBuf>,
    inventory: Mutex<Inventory>,
    pub(in crate::server) retry_needed: AtomicBool,
    pub(in crate::server) permit: Arc<tokio::sync::Semaphore>,
}

impl std::fmt::Debug for Discovery {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("Discovery").finish_non_exhaustive()
    }
}

fn scan_error(error: DiscoveryError) -> ScanError {
    match error {
        DiscoveryError::Cancelled => ScanError::Cancelled,
        _ => ScanError::Transient(error.to_string()),
    }
}

// Do not retain paths from a failed walk. A match in another root is still
// useful, but a miss is inconclusive until every root for that provider recovers.
fn root_files<T>(
    result: Result<Vec<T>, ScanError>,
    harness: Harness,
    incomplete: &mut HashSet<Harness>,
) -> Result<Vec<T>, ScanError> {
    match result {
        Err(ScanError::Transient(_)) => {
            incomplete.insert(harness);
            Ok(Vec::new())
        }
        other => other,
    }
}

fn stamp(entry: &SessionFile) -> FileStamp {
    FileStamp {
        byte_size: entry.byte_size.unwrap_or_default(),
        modified_nanos: entry.modified_nanos,
    }
}

fn current(path: &Path, expected: FileStamp) -> bool {
    fs::canonicalize(path).is_ok_and(|actual| actual == path)
        && fs::symlink_metadata(path).is_ok_and(|m| m.is_file() && FileStamp::of(&m) == expected)
}

impl Discovery {
    pub(in crate::server) fn new(sources: &SourceSet) -> Self {
        Self {
            pi: sources.pi_roots.clone(),
            claude: sources.claude_roots.clone(),
            codex: sources.codex_homes.clone(),
            databases: sources.databases.clone(),
            inventory: Mutex::default(),
            retry_needed: AtomicBool::new(false),
            permit: Arc::new(tokio::sync::Semaphore::new(1)),
        }
    }

    // Serialise inventory replacement and catalogue publication with resolution. A scan
    // cannot install an older snapshot after a lookup has added another thread.
    pub(in crate::server) fn refresh(
        &self,
        catalog: &SessionCatalog,
        stop: &AtomicBool,
    ) -> Result<bool, ScanError> {
        let mut inventory = self
            .inventory
            .lock()
            .map_err(|_| ScanError::Transient("inventory unavailable".into()))?;
        let mut pi = Vec::new();
        let mut claude = Vec::new();
        let mut codex = Vec::new();
        let mut incomplete = HashSet::new();
        for root in &self.pi {
            pi.extend(root_files(
                catalog::pi_files(root, Some(stop)),
                Harness::Pi,
                &mut incomplete,
            )?);
        }
        for root in &self.claude {
            let found = discovery::find_files(root, Some(stop)).map_err(scan_error);
            claude.extend(
                root_files(found, Harness::ClaudeCode, &mut incomplete)?
                    .into_iter()
                    .filter(|file| file.kind == FileKind::Main),
            );
        }
        for home in &self.codex {
            let found = codex_discovery::find_files(home, Some(stop)).map_err(scan_error);
            codex.extend(root_files(found, Harness::Codex, &mut incomplete)?);
        }
        if stop.load(Ordering::Acquire) {
            return Err(ScanError::Cancelled);
        }
        self.retry_needed
            .store(!incomplete.is_empty(), Ordering::Release);
        inventory.incomplete = incomplete;
        inventory.listings.pi.retain(&pi);
        inventory.listings.claude.retain(&claude);
        inventory.listings.codex.retain(&codex);
        let mut files = Files::new();
        index(&mut files, Harness::Pi, pi, Candidate::Pi);
        index(&mut files, Harness::ClaudeCode, claude, Candidate::Claude);
        index(&mut files, Harness::Codex, codex, Candidate::Codex);
        inventory.files = files;
        let snapshot = catalog
            .snapshot()
            .map_err(|e| ScanError::Transient(e.to_string()))?;
        let retained = snapshot
            .sessions
            .iter()
            .filter(|entry| {
                inventory
                    .files
                    .get(&Target::of(entry))
                    .is_some_and(|group| {
                        group.iter().any(|candidate| {
                            let file = candidate.file();
                            file.path() == entry.locator.path() && file.stamp() == stamp(entry)
                        })
                    })
            })
            .cloned()
            .collect();
        catalog
            .install(retained, false)
            .map_err(|e| ScanError::Transient(e.to_string()))
    }

    // Never infer uniqueness from a partial set of databases. Recheck even on a
    // cache hit: a commit in another WAL can introduce a duplicate or remove it.
    fn database(
        &self,
        native_id: &str,
        identities: &mut HashMap<PathBuf, Arc<storage::FileIdentity>>,
    ) -> Result<Option<DatabaseBinding>, AppError> {
        let mut found = None;
        for path in &self.databases {
            let identity = || {
                if !fs::symlink_metadata(path).is_ok_and(|m| m.is_file())
                    || !fs::canonicalize(path).is_ok_and(|actual| actual == *path)
                {
                    return Err(AppError::OpenCodeUnavailable);
                }
                storage::file_identity(path).map_err(|_| AppError::OpenCodeUnavailable)
            };
            let before = identity()?;
            // Replacing the sole strong reference invalidates all previously issued
            // bindings for this path, even if the old file is later restored.
            if identities.get(path).map(Arc::as_ref) != Some(&before) {
                identities.insert(path.clone(), Arc::new(before));
            }
            let current = &identities[path];
            let listed = storage::has_main_session(path, native_id)
                .map_err(crate::source::LoadError::Storage)
                .map_err(|error| AppError::Shared(Arc::new(error.into())))?;
            if identity()? != **current {
                return Err(AppError::OpenCodeUnavailable);
            }
            if listed {
                if found.is_some() {
                    return Err(AppError::AmbiguousSession);
                }
                found = Some(DatabaseBinding {
                    path: path.clone(),
                    native_id: native_id.into(),
                    identity: Arc::downgrade(current),
                });
            }
        }
        Ok(found)
    }

    // An explicit resolve can follow a move. A read by reference must still point
    // to the issued path, even if a watcher removed its old listing on append.
    pub(in crate::server) fn locator(
        &self,
        catalog: &SessionCatalog,
        id: &str,
    ) -> Result<SessionLocator, AppError> {
        let mut inventory = self
            .inventory
            .lock()
            .map_err(|_| AppError::CatalogRefreshUnavailable)?;
        let Inventory {
            databases,
            identities,
            ..
        } = &mut *inventory;
        if let Some(binding) = databases.get(id) {
            if !self
                .database(&binding.native_id, identities)?
                .is_some_and(|current| current.identity.ptr_eq(&binding.identity))
            {
                return Err(AppError::NotFound);
            }
            return Ok(SessionLocator::OpenCode {
                database: binding.path.clone(),
                native_id: binding.native_id.clone(),
            });
        }
        let (target, issued) = inventory
            .issued
            .get(id)
            .cloned()
            .ok_or(AppError::NotFound)?;
        let snapshot = catalog.snapshot()?;
        let unchanged = inventory
            .files
            .get(&target)
            .is_some_and(|group| group.len() == 1)
            && snapshot.sessions.iter().any(|entry| {
                entry.id == id && entry.locator == issued && current(issued.path(), stamp(entry))
            });
        if !unchanged {
            inventory.list(catalog, &target)?;
        }
        let latest = catalog.snapshot()?;
        let entry = catalog::resolve_session(&latest.sessions, id)?;
        if entry.locator != issued {
            return Err(AppError::NotFound);
        }
        Ok(issued)
    }

    pub(in crate::server) fn resolve(
        &self,
        catalog: &SessionCatalog,
        target: &Target,
    ) -> Result<Option<String>, AppError> {
        let mut inventory = self
            .inventory
            .lock()
            .map_err(|_| AppError::CatalogRefreshUnavailable)?;
        if target.is_database() {
            let Some(binding) = self.database(&target.name, &mut inventory.identities)? else {
                return Ok(None);
            };
            let id = opencode_reference(&target.name);
            if inventory
                .databases
                .get(&id)
                .is_some_and(|previous| previous.native_id != target.name)
            {
                return Err(AppError::AmbiguousSession);
            }
            inventory.databases.insert(id.clone(), binding);
            return Ok(Some(id));
        }
        let Some(id) = inventory.list(catalog, target)? else {
            return Ok(None);
        };
        let snapshot = catalog.snapshot()?;
        let entry = catalog::resolve_session(&snapshot.sessions, &id)?;
        if let Some((owner, locator)) = inventory.issued.get(&id) {
            if owner != target {
                return Err(AppError::AmbiguousSession);
            }
            if inventory.incomplete.contains(&target.harness) && locator != &entry.locator {
                return Err(AppError::CatalogRefreshUnavailable);
            }
        }
        inventory
            .issued
            .insert(id.clone(), (target.clone(), entry.locator.clone()));
        Ok(Some(id))
    }
}

impl Inventory {
    fn list(
        &mut self,
        catalog: &SessionCatalog,
        target: &Target,
    ) -> Result<Option<String>, AppError> {
        let miss = if self.incomplete.contains(&target.harness) {
            Err(AppError::CatalogRefreshUnavailable)
        } else {
            Ok(None)
        };
        let Some(group) = self.files.get_mut(target) else {
            return miss;
        };
        if group.len() > 64 {
            return Err(AppError::AmbiguousSession);
        }
        let mut entries = Vec::new();
        let mut paths = HashSet::new();
        for candidate in group {
            if paths.insert(candidate.file().path().to_owned()) {
                entries.extend(self.listings.read_stable(candidate, open)?);
            }
        }
        entries.sort_by(|a, b| {
            b.modified_at
                .cmp(&a.modified_at)
                .then_with(|| a.id.cmp(&b.id))
                .then_with(|| a.locator.path().cmp(b.locator.path()))
        });
        // Codex can briefly have both active and archived copies of a rollout.
        if target.harness == Harness::Codex {
            let mut ids = HashSet::new();
            entries
                .retain(|entry| ids.insert(entry.id.clone()) && entry.parent_reference.is_none());
        }
        let selected = entries.first().map(|entry| entry.id.clone());
        let snapshot = catalog.snapshot()?;
        entries.extend(
            snapshot
                .sessions
                .iter()
                .filter(|entry| Target::of(entry) != *target)
                .cloned(),
        );
        catalog.install(entries, false)?;
        if selected.is_none() {
            return miss;
        }
        Ok(selected)
    }
}
