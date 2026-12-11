//! Disposable, local SQLite storage shared by servers with the same sources.

use super::{
    analysis::hash_bytes,
    prompt_index::{self, Backend, Index},
    sources::SourceSet,
    totals::SessionTotals,
};
use rusqlite::{params, Connection, OpenFlags};
use std::{
    collections::{HashMap, HashSet},
    ffi::OsStr,
    fs::{self, File, OpenOptions, TryLockError},
    io::{self, Read},
    path::{Path, PathBuf},
    sync::Arc,
    time::Duration,
};

const SCHEMA_VERSION: u32 = 2;
const APPLICATION_ID: u32 = u32::from_be_bytes(*b"HWTR");
const BUSY_TIMEOUT: Duration = Duration::from_secs(3);
const WRITE_BATCH: usize = 128;
pub(super) const RETRY_INTERVAL: Duration = Duration::from_secs(3);
const SCHEMA: &str = "
    CREATE TABLE sessions (
        reference TEXT PRIMARY KEY NOT NULL,
        identity BLOB NOT NULL,
        figures TEXT NOT NULL,
        figures_version TEXT NOT NULL
    ) STRICT;
";

pub(super) struct Location {
    path: PathBuf,
    explicit: bool,
    roots: Vec<PathBuf>,
    databases: Vec<PathBuf>,
}

impl Location {
    pub(super) fn new(sources: &SourceSet, path: Option<PathBuf>) -> Option<Self> {
        let groups = [
            &sources.pi_roots,
            &sources.databases,
            &sources.claude_roots,
            &sources.vscode_user_dirs,
            &sources.codex_homes,
            &sources.copilot_homes,
        ];
        let explicit = path.is_some();
        let path = path.or_else(|| {
            let mut hasher = blake3::Hasher::new();
            for (source, paths) in groups.into_iter().enumerate() {
                hasher.update(&[source as u8]);
                hasher.update(&(paths.len() as u64).to_le_bytes());
                let mut paths: Vec<_> = paths.iter().collect();
                paths.sort_unstable();
                for path in paths {
                    hash_bytes(&mut hasher, path.as_os_str().as_encoded_bytes());
                }
            }
            Some(cache_dir()?.join(format!("sessions-{}.db", hasher.finalize().to_hex())))
        })?;
        Some(Self {
            path,
            explicit,
            roots: groups
                .into_iter()
                .enumerate()
                .filter(|(source, _)| *source != 1)
                .flat_map(|(_, paths)| paths.iter().cloned())
                .collect(),
            databases: sources
                .databases
                .iter()
                .flat_map(|db| {
                    [
                        db.clone(),
                        suffix(db, "-wal"),
                        suffix(db, "-shm"),
                        suffix(db, "-journal"),
                    ]
                })
                .collect(),
        })
    }

    fn prepare(self) -> io::Result<CachePaths> {
        let invalid = || io::Error::other("invalid cache location");
        let name = self.path.file_name().ok_or_else(invalid)?;
        let parent = self.path.parent().ok_or_else(invalid)?;
        let parent = resolve_folder(if parent.as_os_str().is_empty() {
            Path::new(".")
        } else {
            parent
        })?;
        let path = parent.join(name);
        let writer = suffix(&path, ".lock");
        let readers = suffix(&writer, ".readers");
        let protected = |file: &Path| {
            self.roots.iter().any(|root| file.starts_with(root))
                || self.databases.iter().any(|db| file == db)
        };
        for file in [
            path.clone(),
            writer.clone(),
            readers.clone(),
            suffix(&path, "-wal"),
            suffix(&path, "-shm"),
            suffix(&path, "-journal"),
        ] {
            if protected(&file) {
                return Err(invalid());
            }
            match fs::symlink_metadata(&file) {
                Ok(meta) if !meta.is_file() => return Err(invalid()),
                // The standard library exposes the link count on Unix.
                #[cfg(unix)]
                Ok(meta) if std::os::unix::fs::MetadataExt::nlink(&meta) != 1 => {
                    return Err(invalid());
                }
                Ok(_) => {
                    let resolved = file.canonicalize()?;
                    if protected(&resolved) {
                        return Err(invalid());
                    }
                }
                Err(error) if error.kind() == io::ErrorKind::NotFound => {}
                Err(error) => return Err(error),
            }
        }
        fs::create_dir_all(parent)?;
        Ok(CachePaths {
            database: path,
            writer,
            readers,
            explicit: self.explicit,
        })
    }
}

pub(super) struct CachePaths {
    database: PathBuf,
    writer: PathBuf,
    explicit: bool,
    readers: PathBuf,
}

impl CachePaths {
    pub(super) fn read_only<T>(
        &self,
        query: impl FnOnce(&mut Connection) -> T,
    ) -> Result<Option<T>> {
        match fs::metadata(&self.database) {
            Ok(_) => {}
            Err(error) if error.kind() == io::ErrorKind::NotFound => return Ok(None),
            Err(error) => return Err(error.into()),
        }
        // SQLite closes before the shared lock is released, including on Windows.
        let guard = File::open(&self.readers)?;
        guard.try_lock_shared().map_err(io::Error::from)?;
        self.check_ownership()?;
        let mut db = connect(&self.database, OpenFlags::SQLITE_OPEN_READ_ONLY)?;
        check_schema(&db)?;
        Ok(Some(query(&mut db)))
    }

    fn sqlite_companions(&self) -> [PathBuf; 3] {
        ["-wal", "-shm", "-journal"].map(|name| suffix(&self.database, name))
    }

    fn check_ownership(&self) -> Result<()> {
        if !self.explicit {
            return Ok(());
        }
        match File::open(&self.database) {
            Ok(file) if file.metadata()?.len() > 0 => {
                // Read the SQLite header without SQLite opening or recovering
                // a foreign database or touching its journal files.
                let mut header = [0; 72];
                (&file).read_exact(&mut header)?;
                if &header[..16] == b"SQLite format 3\0"
                    && header[68..72] == APPLICATION_ID.to_be_bytes()
                {
                    return Ok(());
                }
            }
            Ok(_) => {
                if self.no_sqlite_companions()? {
                    return Ok(());
                }
            }
            Err(error) if error.kind() == io::ErrorKind::NotFound => {
                if self.no_sqlite_companions()? {
                    return Ok(());
                }
            }
            Err(error) => return Err(error.into()),
        }
        Err("explicit cache path belongs to another file".into())
    }

    fn no_sqlite_companions(&self) -> io::Result<bool> {
        for path in self.sqlite_companions() {
            match fs::symlink_metadata(path) {
                Ok(_) => return Ok(false),
                Err(error) if error.kind() == io::ErrorKind::NotFound => {}
                Err(error) => return Err(error),
            }
        }
        Ok(true)
    }
}

// Resolve existing ancestors before creating any folders, including symlinked parents.
fn resolve_folder(path: &Path) -> io::Result<PathBuf> {
    match path.canonicalize() {
        Ok(path) => Ok(path),
        Err(error) if error.kind() == io::ErrorKind::NotFound => {
            let (Some(parent), Some(name)) = (path.parent(), path.file_name()) else {
                return Err(error);
            };
            Ok(resolve_folder(if parent.as_os_str().is_empty() {
                Path::new(".")
            } else {
                parent
            })?
            .join(name))
        }
        Err(error) => Err(error),
    }
}

fn cache_dir() -> Option<PathBuf> {
    #[cfg(target_os = "macos")]
    let base = std::env::home_dir()?.join("Library/Caches");
    #[cfg(windows)]
    let base = PathBuf::from(std::env::var_os("LOCALAPPDATA")?);
    #[cfg(not(any(target_os = "macos", windows)))]
    let base = std::env::var_os("XDG_CACHE_HOME")
        .map(PathBuf::from)
        .filter(|path| path.is_absolute())
        .or_else(|| Some(std::env::home_dir()?.join(".cache")))?;
    Some(base.join("highwater"))
}

fn suffix(path: &Path, suffix: &str) -> PathBuf {
    let mut result = path.as_os_str().to_owned();
    result.push(OsStr::new(suffix));
    result.into()
}

// Bump this when the cached figures format or figures-only calculations change.
const FIGURES_VERSION: u32 = 3;

fn figures_version() -> String {
    let analysis_version = crate::analysis::ANALYSIS_OUTPUT_VERSION;
    format!(
        "{FIGURES_VERSION}:{analysis_version}:{}:{}",
        env!("CARGO_PKG_VERSION"),
        crate::pricing::embedded_digest()
    )
}

pub(super) type Identity = [u8; 32];

pub(super) struct Row {
    pub reference: String,
    pub figures: Option<(Identity, SessionTotals)>,
    pub prompts: Option<(Identity, String)>,
}

pub(super) struct Cache {
    // Close SQLite before releasing the writer lock.
    writer: Option<Arc<tokio::sync::Mutex<Connection>>>,
    writer_lock: Option<File>,
    paths: Option<Arc<CachePaths>>,
    index: Option<Index>,
    version: String,
}

type Result<T> = std::result::Result<T, Box<dyn std::error::Error>>;
pub(super) type Rows = HashMap<String, (Identity, SessionTotals)>;

impl Cache {
    pub(super) fn open(location: Location, index: Option<&Index>) -> Option<Self> {
        match location.prepare() {
            Ok(paths) => Some(Self {
                writer: None,
                writer_lock: None,
                paths: Some(Arc::new(paths)),
                version: figures_version(),
                index: index.cloned(),
            }),
            Err(_) => {
                unavailable("cannot prepare the cache location");
                None
            }
        }
    }

    pub(super) fn in_memory(index: &Index) -> Result<Self> {
        let db = Connection::open_in_memory()?;
        db.execute_batch(SCHEMA)?;
        db.execute_batch(prompt_index::SCHEMA)?;
        db.pragma_update(None, "application_id", APPLICATION_ID)?;
        db.pragma_update(None, "user_version", SCHEMA_VERSION)?;
        let writer = Arc::new(tokio::sync::Mutex::new(db));
        *index.write().expect("prompt index backend") = Backend::Memory(Arc::clone(&writer));
        Ok(Self {
            writer: Some(writer),
            writer_lock: None,
            paths: None,
            version: figures_version(),
            index: Some(Arc::clone(index)),
        })
    }

    pub(super) fn is_disk(&self) -> bool {
        self.paths.is_some()
    }

    pub(super) fn indexes_prompts(&self) -> bool {
        self.index.is_some() && self.is_writer()
    }

    pub(super) fn is_writer(&self) -> bool {
        self.writer.is_some()
    }

    /// A shared-cache writer may update the index without this process reading a session.
    pub(super) fn shared_index_stamp(&self) -> Option<[Option<crate::discovery::FileStamp>; 2]> {
        if self.is_writer() || self.index.is_none() {
            return None;
        }
        let database = &self.paths.as_ref()?.database;
        Some([database.clone(), suffix(database, "-wal")].map(|path| {
            fs::metadata(path)
                .ok()
                .map(|metadata| crate::discovery::FileStamp::of(&metadata))
        }))
    }

    /// Return the rows on acquiring the writer lock. A lock retry alone does
    /// not open SQLite while another server is the writer.
    pub(super) fn try_writer(&mut self) -> Result<Option<Rows>> {
        let paths = self.paths.as_ref().expect("disk cache");
        let lock = lock_file(&paths.writer)?;
        match lock.try_lock() {
            Ok(()) => {}
            Err(TryLockError::WouldBlock) => {
                self.publish_disk(paths);
                return Ok(None);
            }
            Err(TryLockError::Error(error)) => return Err(error.into()),
        }
        paths.check_ownership()?;
        lock_file(&paths.readers)?;
        let opened = (|| {
            let db = connect(&paths.database, OpenFlags::SQLITE_OPEN_READ_WRITE)?;
            let rows = self.read_rows(&db)?;
            configure_writer(&db)?;
            Ok::<_, Box<dyn std::error::Error>>((db, rows))
        })();
        let (db, rows) = match opened {
            Ok(result) => result,
            Err(error) if sqlite_busy(error.as_ref()) => return Ok(None),
            Err(_) => {
                let Some(db) = self.recreate(paths)? else {
                    return Ok(None);
                };
                (db, Rows::new())
            }
        };
        if self.index.is_some() {
            db.execute_batch(prompt_index::SCHEMA)?;
            self.publish_disk(paths);
        } else {
            db.execute_batch(
                "BEGIN;
                 DROP TABLE IF EXISTS prompts;
                 DROP TABLE IF EXISTS prompt_entries;
                 COMMIT;",
            )?;
        }
        self.writer = Some(Arc::new(tokio::sync::Mutex::new(db)));
        self.writer_lock = Some(lock);
        Ok(Some(rows))
    }

    fn publish_disk(&self, paths: &Arc<CachePaths>) {
        if let Some(index) = &self.index {
            *index.write().expect("prompt index backend") = Backend::Disk(Arc::clone(paths));
        }
    }

    pub(super) fn read_all(&self) -> Result<Rows> {
        self.read(|db| self.read_rows(db))
    }

    pub(super) fn lookup(&self, references: &[(&str, Identity)]) -> Result<Rows> {
        if references.is_empty() {
            return Ok(Rows::new());
        }
        self.read(|db| {
            let mut statement = db.prepare_cached(
                "SELECT reference, identity, figures FROM sessions
                 WHERE reference = ?1 AND identity = ?2 AND figures_version = ?3",
            )?;
            let mut result = Rows::new();
            for (reference, identity) in references {
                let mut rows = statement.query(params![reference, identity, self.version])?;
                if let Some(row) = rows.next()? {
                    insert_row(row, &mut result);
                }
            }
            Ok(result)
        })
    }

    fn read(&self, query: impl FnOnce(&Connection) -> Result<Rows>) -> Result<Rows> {
        if let Some(writer) = &self.writer {
            return query(&writer.blocking_lock());
        }
        // The writer may still be opening or rebuilding the database.
        self.paths
            .as_ref()
            .expect("disk cache")
            .read_only(|db| query(db))
            .unwrap_or_default()
            .unwrap_or_else(|| Ok(Rows::new()))
    }

    fn read_rows(&self, db: &Connection) -> Result<Rows> {
        check_schema(db)?;
        let mut statement = db.prepare_cached(
            "SELECT reference, identity, figures FROM sessions WHERE figures_version = ?1",
        )?;
        let mut rows = statement.query([&self.version])?;
        let mut result = Rows::new();
        while let Some(row) = rows.next()? {
            insert_row(row, &mut result);
        }
        Ok(result)
    }

    fn recreate(&self, paths: &CachePaths) -> Result<Option<Connection>> {
        let guard = lock_file(&paths.readers)?;
        let deadline = std::time::Instant::now() + BUSY_TIMEOUT;
        loop {
            match guard.try_lock() {
                Ok(()) => break,
                Err(TryLockError::WouldBlock) if std::time::Instant::now() < deadline => {
                    std::thread::sleep(Duration::from_millis(20));
                }
                Err(TryLockError::WouldBlock) => return Ok(None),
                Err(error) => return Err(io::Error::from(error).into()),
            }
        }
        paths.check_ownership()?;
        for path in std::iter::once(paths.database.clone()).chain(paths.sqlite_companions()) {
            match fs::remove_file(path) {
                Ok(()) => {}
                Err(error) if error.kind() == io::ErrorKind::NotFound => {}
                Err(error) => return Err(error.into()),
            }
        }
        let mut db = connect(
            &paths.database,
            OpenFlags::SQLITE_OPEN_READ_WRITE | OpenFlags::SQLITE_OPEN_CREATE,
        )?;
        // Commit the application ID to the database header before enabling WAL.
        let tx = db.transaction()?;
        tx.execute_batch(SCHEMA)?;
        tx.pragma_update(None, "application_id", APPLICATION_ID)?;
        tx.pragma_update(None, "user_version", SCHEMA_VERSION)?;
        tx.commit()?;
        configure_writer(&db)?;
        Ok(Some(db))
    }

    pub(super) fn store(&mut self, rows: &[Row]) -> Result<()> {
        let Some(db) = &self.writer else {
            return Ok(());
        };
        for rows in rows.chunks(WRITE_BATCH) {
            let mut connection = db.blocking_lock();
            let tx = connection.transaction()?;
            {
                let mut upsert = tx.prepare_cached(
                    "INSERT INTO sessions (reference, identity, figures, figures_version)
                     VALUES (?1, ?2, ?3, ?4)
                     ON CONFLICT(reference) DO UPDATE SET identity = excluded.identity,
                       figures = excluded.figures, figures_version = excluded.figures_version",
                )?;
                for row in rows {
                    if let Some((identity, figures)) = &row.figures {
                        upsert.execute(params![
                            row.reference,
                            identity,
                            serde_json::to_string(figures)?,
                            self.version,
                        ])?;
                    }
                    if let Some((identity, text)) = &row.prompts {
                        prompt_index::store(&tx, &row.reference, "", identity, text)?;
                    }
                }
            }
            tx.commit()?;
        }
        Ok(())
    }

    pub(super) fn replace_database(
        &self,
        database: &Path,
        prompts: &[(String, String)],
        retry: bool,
    ) -> Result<()> {
        let source = prompt_index::database_key(database);
        let prompts: Vec<_> = prompts
            .iter()
            .map(|(reference, text)| {
                let hash = blake3::hash(text.as_bytes());
                (reference, text, hash)
            })
            .collect();
        let mut db = self.writer.as_ref().expect("writer").blocking_lock();
        let tx = db.transaction()?;
        let mut previous = tx
            .prepare_cached(
                "SELECT reference, rowid, identity, prompts_version FROM prompt_entries WHERE source = ?1",
            )?
            .query_map([&source], |row| {
                Ok((row.get::<_, String>(0)?, (
                    row.get::<_, i64>(1)?,
                    row.get::<_, Option<Vec<u8>>>(2)?,
                    row.get::<_, u32>(3)?,
                )))
            })?
            .collect::<rusqlite::Result<HashMap<_, _>>>()?;
        for (reference, text, hash) in prompts {
            let matches = previous
                .remove(reference)
                .is_some_and(|(_, identity, version)| {
                    retry
                        || (version == prompt_index::RULES_VERSION
                            && identity.as_deref() == Some(hash.as_bytes()))
                });
            if !matches {
                prompt_index::store(&tx, reference, &source, hash.as_bytes(), text)?;
            }
        }
        // A failed read supplies empty text, not evidence that a prompt was removed.
        if !retry {
            for (rowid, _, _) in previous.into_values() {
                prompt_index::remove(&tx, rowid)?;
            }
        }
        tx.commit()?;
        Ok(())
    }

    pub(super) fn file_prompts(&self) -> Result<HashMap<String, Identity>> {
        let mut indexed = HashMap::new();
        if self.indexes_prompts() {
            let db = self.writer.as_ref().expect("writer").blocking_lock();
            let mut query = db.prepare(
                "SELECT reference, identity FROM prompt_entries
                 WHERE source = '' AND prompts_version = ?1",
            )?;
            let mut rows = query.query([prompt_index::RULES_VERSION])?;
            while let Some(row) = rows.next()? {
                if let Ok(identity) = row.get_ref(1)?.as_blob()?.try_into() {
                    indexed.insert(row.get(0)?, identity);
                }
            }
        }
        Ok(indexed)
    }

    pub(super) fn prune(
        &mut self,
        references: &HashSet<&str>,
        prompts: &prompt_index::CurrentSessions<'_>,
    ) -> Result<()> {
        let Some(db) = &self.writer else {
            return Ok(());
        };
        let deleted: Vec<_> = {
            let connection = db.blocking_lock();
            let mut deleted = HashMap::new();
            let mut statement = connection.prepare("SELECT reference FROM sessions")?;
            for reference in statement.query_map([], |row| row.get::<_, String>(0))? {
                let reference = reference?;
                if !references.contains(reference.as_str()) {
                    deleted.insert(reference, Vec::new());
                }
            }
            if self.index.is_some() {
                let mut statement =
                    connection.prepare("SELECT rowid, reference, source FROM prompt_entries")?;
                let mut rows = statement.query([])?;
                while let Some(row) = rows.next()? {
                    let reference = row.get_ref(1)?.as_str()?;
                    let source = row.get_ref(2)?.as_str()?;
                    if !prompts
                        .get(source)
                        .is_some_and(|entries| entries.contains(reference))
                    {
                        deleted
                            .entry(reference.to_owned())
                            .or_default()
                            .push(row.get::<_, i64>(0)?);
                    }
                }
            }
            deleted.into_iter().collect()
        };
        for deleted in deleted.chunks(WRITE_BATCH) {
            let mut connection = db.blocking_lock();
            let tx = connection.transaction()?;
            for (reference, rowids) in deleted {
                if !references.contains(reference.as_str()) {
                    tx.prepare_cached("DELETE FROM sessions WHERE reference = ?1")?
                        .execute([reference])?;
                }
                for rowid in rowids {
                    prompt_index::remove(&tx, *rowid)?;
                }
            }
            tx.commit()?;
        }
        Ok(())
    }
}

fn lock_file(path: &Path) -> io::Result<File> {
    OpenOptions::new()
        .read(true)
        .write(true)
        .create(true)
        .truncate(false)
        .open(path)
}

fn connect(path: &Path, flags: OpenFlags) -> rusqlite::Result<Connection> {
    let db = Connection::open_with_flags(path, flags)?;
    db.busy_timeout(BUSY_TIMEOUT)?;
    Ok(db)
}

fn configure_writer(db: &Connection) -> Result<()> {
    let journal: String =
        db.pragma_update_and_check(None, "journal_mode", "WAL", |row| row.get(0))?;
    if journal != "wal" {
        return Err("cache requires WAL".into());
    }
    db.pragma_update(None, "synchronous", "NORMAL")?;
    Ok(())
}

fn check_schema(db: &Connection) -> Result<()> {
    let application: u32 = db.pragma_query_value(None, "application_id", |row| row.get(0))?;
    let schema: u32 = db.pragma_query_value(None, "user_version", |row| row.get(0))?;
    if application != APPLICATION_ID || schema != SCHEMA_VERSION {
        return Err("cache application or schema version changed".into());
    }
    Ok(())
}

fn insert_row(row: &rusqlite::Row<'_>, rows: &mut Rows) {
    let decode = || -> Result<_> {
        let identity = row.get_ref(1)?.as_blob()?.try_into()?;
        let figures = serde_json::from_str(row.get_ref(2)?.as_str()?)?;
        Ok((row.get(0)?, (identity, figures)))
    };
    if let Ok((reference, figures)) = decode() {
        rows.insert(reference, figures);
    }
}

fn sqlite_busy(error: &(dyn std::error::Error + 'static)) -> bool {
    error
        .downcast_ref::<rusqlite::Error>()
        .is_some_and(|error| {
            matches!(
                error.sqlite_error_code(),
                Some(rusqlite::ErrorCode::DatabaseBusy | rusqlite::ErrorCode::DatabaseLocked)
            )
        })
}

pub(super) fn unavailable(reason: &str) {
    eprintln!("session cache disabled: {reason}");
}
