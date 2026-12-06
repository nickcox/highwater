//! Opt-in private export. Never invokes analysis reconciliation or candidate workers.

mod cases;
mod duplicates;
mod snapshots;
#[cfg(unix)]
mod tests;

use crate::domain::Harness;
use serde::Deserialize;
use serde_json::{json, Value};
use std::{
    collections::{BTreeMap, HashMap},
    fs::{self, File},
    io::{BufRead, BufReader, BufWriter, Write},
    path::{Path, PathBuf},
};

const SCHEMA: u32 = 1;
const EVIDENCE_POLICY: &str = "provider-usage-and-composition-v3";
const PREVIOUS_EVIDENCE_POLICY: &str = "provider-usage-and-composition-v2";
const KEY_NAME: &str = "tokenizer-bench.key";
const CORPUS: &str = "corpus.jsonl";
const MANIFEST: &str = "export-manifest.json";
type Failure = &'static str;
type Counts = BTreeMap<String, usize>;
type TargetStratum = (
    &'static str,
    Option<String>,
    Option<String>,
    Option<String>,
    &'static str,
);
type Id = blake3::Hash;

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Config {
    schema_version: u32,
    evidence_policy: String,
    output_dir: PathBuf,
    seed: u64,
    source_roots: Option<BTreeMap<String, Vec<PathBuf>>>,
    max_sessions: Option<usize>,
    identity_key_file: Option<PathBuf>,
}

#[derive(Default)]
struct Inventory {
    sources: BTreeMap<&'static str, Counts>,
    reasons: Counts,
    source_reasons: Counts,
    case_reasons: Counts,
    evidence: Counts,
    trials: Counts,
    strata: BTreeMap<TargetStratum, Counts>,
    provenance: Vec<Value>,
}

fn increment(counts: &mut Counts, code: &str) {
    *counts.entry(code.to_owned()).or_default() += 1;
}

impl Inventory {
    fn source(&mut self, harness: Harness, code: Failure) {
        increment(self.sources.entry(harness.as_str()).or_default(), code);
    }

    fn exclude(&mut self, harness: Harness, code: Failure) {
        self.source(harness, code);
        increment(&mut self.reasons, code);
        increment(&mut self.source_reasons, code);
    }

    fn case_exclusion(&mut self, code: &str) {
        increment(&mut self.reasons, code);
        increment(&mut self.case_reasons, code);
    }

    fn case(&mut self, row: &Value) -> Result<(), Failure> {
        let harness = Harness::ALL
            .into_iter()
            .map(Harness::as_str)
            .find(|&name| row["harness"] == name)
            .ok_or("spoolReadFailed")?;
        let trial = ["inputGrowth", "output", "wholeContext", "textParity"]
            .into_iter()
            .find(|&name| row["trial"] == name)
            .ok_or("spoolReadFailed")?;
        let evidence = row["evidence"].as_str().ok_or("spoolReadFailed")?;
        let target = |field: &str| row["target"][field].as_str().map(str::to_owned);
        increment(&mut self.evidence, evidence);
        increment(&mut self.trials, trial);
        increment(
            self.strata
                .entry((
                    harness,
                    target("provider"),
                    target("model"),
                    target("api"),
                    trial,
                ))
                .or_default(),
            evidence,
        );
        for code in row["exclusions"].as_array().ok_or("spoolReadFailed")? {
            self.case_exclusion(code.as_str().ok_or("spoolReadFailed")?);
        }
        Ok(())
    }
}

struct Identity([u8; 32]);

impl Identity {
    fn id(&self, domain: &str, fields: &[&[u8]]) -> Id {
        let mut hash = blake3::Hasher::new_keyed(&self.0);
        for field in std::iter::once(domain.as_bytes()).chain(fields.iter().copied()) {
            hash.update(&(field.len() as u64).to_le_bytes());
            hash.update(field);
        }
        hash.finalize()
    }
}

// Group relations are connected components. Choose the smallest digest as the representative,
// independent of discovery order. Related IDs can include a parent absent from the sample.
#[derive(Default)]
struct Groups {
    parents: HashMap<Id, Id>,
    witnesses: HashMap<Id, Id>,
}

impl Groups {
    fn root(&mut self, id: Id) -> Id {
        let mut root = id;
        while let Some(&parent) = self.parents.get(&root) {
            root = parent;
        }
        let mut child = id;
        while let Some(parent) = self.parents.insert(child, root) {
            if parent == root {
                return root;
            }
            child = parent;
        }
        self.parents.remove(&child);
        root
    }

    fn link(&mut self, a: Id, b: Id) {
        let [mut a, mut b] = [self.root(a), self.root(b)];
        if a.as_bytes() > b.as_bytes() {
            std::mem::swap(&mut a, &mut b);
        }
        if a != b {
            self.parents.insert(b, a);
        }
    }

    fn observe(&mut self, session: Id, witness: Id) {
        if let Some(previous) = self.witnesses.insert(witness, session) {
            self.link(session, previous);
        }
    }
}

fn private_path(path: &Path, directory: bool) -> Result<(), Failure> {
    let metadata = fs::symlink_metadata(path).map_err(|_| "privatePathUnavailable")?;
    if !path.is_absolute()
        || (directory && !metadata.is_dir())
        || (!directory && !metadata.is_file())
    {
        return Err("invalidPrivatePath");
    }
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        if metadata.permissions().mode() & 0o077 != 0 {
            return Err("insecurePermissions");
        }
    }
    #[cfg(not(unix))]
    return Err("permissionsNotVerifiedOnPlatform");
    #[cfg(unix)]
    Ok(())
}

fn identity(config: &Config) -> Result<Identity, Failure> {
    let default = config.output_dir.join(KEY_NAME);
    let path = config.identity_key_file.as_deref().unwrap_or(&default);
    if config.identity_key_file.is_none() && !path.exists() {
        let mut key = [0_u8; 32];
        getrandom::fill(&mut key).map_err(|_| "identityRandomUnavailable")?;
        let mut file = tempfile::NamedTempFile::new_in(&config.output_dir)
            .map_err(|_| "identityKeyUnavailable")?;
        file.write_all(&key).map_err(|_| "identityKeyUnavailable")?;
        file.persist_noclobber(path)
            .map_err(|_| "identityKeyUnavailable")?;
    }
    private_path(path, false)?;
    let bytes = fs::read(path).map_err(|_| "identityKeyUnavailable")?;
    Ok(Identity(
        bytes.try_into().map_err(|_| "invalidIdentityKey")?,
    ))
}

fn validate(config: &Config) -> Result<(), Failure> {
    if config.schema_version != SCHEMA
        || config.evidence_policy != EVIDENCE_POLICY
        || config.max_sessions == Some(0)
    {
        return Err("invalidConfig");
    }
    if config.source_roots.as_ref().is_some_and(|sources| {
        sources.is_empty()
            || sources.iter().any(|(source, paths)| {
                !Harness::ALL.iter().any(|h| h.as_str() == source)
                    || paths.is_empty()
                    || paths.iter().any(|path| !path.is_absolute())
            })
    }) {
        return Err("invalidSourceRoots");
    }
    private_path(&config.output_dir, true)?;
    for name in [CORPUS, MANIFEST] {
        if config.output_dir.join(name).symlink_metadata().is_ok() {
            return Err("outputAlreadyExists");
        }
    }
    Ok(())
}

fn private_options() -> fs::OpenOptions {
    let mut options = fs::OpenOptions::new();
    options.read(true).write(true);
    #[cfg(unix)]
    {
        use std::os::unix::fs::OpenOptionsExt;
        options.mode(0o600);
    }
    options
}

fn export(config: &Config) -> Result<(), Failure> {
    validate(config)?;
    let key = identity(config)?;
    let mut builder = tempfile::Builder::new();
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        builder.permissions(fs::Permissions::from_mode(0o700));
    }
    let work = builder
        .tempdir_in(&config.output_dir)
        .map_err(|_| "privateWorkUnavailable")?;
    let mut inventory = Inventory::default();
    let mut snapshots = snapshots::Snapshots::new(work.path(), &key);
    let locators = snapshots.discover(config, &mut inventory);
    let stage_path = work.path().join("cases");
    let mut spool = BufWriter::new(
        private_options()
            .create_new(true)
            .open(&stage_path)
            .map_err(|_| "writeFailed")?,
    );
    let mut extraction = cases::Extraction::new(&key);
    for locator in locators {
        if let Some((loaded, source)) = snapshots.load(locator, &mut inventory) {
            extraction.session(loaded, source, &mut inventory, &mut spool)?;
        }
    }
    spool.flush().map_err(|_| "writeFailed")?;
    drop(spool);
    extraction.resolve_duplicates(&mut inventory);

    let mut corpus =
        tempfile::NamedTempFile::new_in(&config.output_dir).map_err(|_| "writeFailed")?;
    let mut hash = blake3::Hasher::new();
    let mut rows = 0_usize;
    {
        let mut output = BufWriter::new(corpus.as_file_mut());
        let input = BufReader::new(File::open(stage_path).map_err(|_| "spoolReadFailed")?);
        for line in input.lines() {
            let mut row: Value = serde_json::from_str(&line.map_err(|_| "spoolReadFailed")?)
                .map_err(|_| "spoolReadFailed")?;
            if !extraction.finalise_row(&mut row)? {
                continue;
            }
            inventory.case(&row)?;
            let session = row["sessionId"]
                .as_str()
                .and_then(|id| Id::from_hex(id).ok())
                .ok_or("spoolReadFailed")?;
            row["groupId"] = json!(extraction.group(session).to_hex().as_str());
            let mut bytes = serde_json::to_vec(&row).map_err(|_| "writeFailed")?;
            bytes.push(b'\n');
            hash.update(&bytes);
            output.write_all(&bytes).map_err(|_| "writeFailed")?;
            rows += 1;
        }
        output.flush().map_err(|_| "writeFailed")?;
    }
    let mut manifest =
        tempfile::NamedTempFile::new_in(&config.output_dir).map_err(|_| "writeFailed")?;
    let strata: Vec<_> = inventory
        .strata
        .iter()
        .map(|((harness, provider, model, api, trial), counts)| {
            json!({
                "harness": harness, "target": { "provider": provider, "model": model, "api": api },
                "trial": trial, "evidenceCounts": counts,
            })
        })
        .collect();
    serde_json::to_writer_pretty(manifest.as_file_mut(), &json!({
        "schemaVersion": SCHEMA,
        "evidencePolicy": EVIDENCE_POLICY,
        "seed": config.seed,
        "maxSessions": config.max_sessions,
        "discovery": if config.source_roots.is_some() { "selected" } else { "default" },
        "corpusBlake3": hash.finalize().to_hex().as_str(),
        "caseCount": rows,
        "countsBySource": inventory.sources,
        "countsByExclusion": inventory.reasons,
        "countsBySourceExclusion": inventory.source_reasons,
        "countsByCaseExclusion": inventory.case_reasons,
        "countsByEvidence": inventory.evidence,
        "countsByTrial": inventory.trials,
        "strata": strata,
        "snapshots": inventory.provenance,
        "projection": "highwater-content-only-v1",
        "identityPolicy": "keyed-blake3-v1",
        "groupingPolicy": "session-fork-copied-history-v3",
        "metadata": {
            "callId": "keyed normalised call identity; for growth this is the later call",
            "contextId": "keyed selected ordered request item identities and payload fingerprints",
            "activeBranchId": "keyed ordered call identities selected by the production replay",
            "promptAccounting": "whether the source supplied a full input total or a complete set of separate buckets",
            "baselineProfile": "Highwater estimator profile ID (framing not included)",
            "baselineFamily": "Highwater resolved tokenizer family",
            "baselineMethod": "Highwater tokenizer profile method",
            "baselineFallback": "true only for the character heuristic",
            "sourceLimitations": "production reconstruction codes, or empty for Pi",
            "sourceSnapshotId": "opaque identity of the snapshotted session file or database",
            "outputAccounting": "relationship of the source output counter to reasoning",
            "framing": "no framing added or subtracted; provider usage may include framing",
        },
        "limitations": [
            "default Pi discovery supplements catalogue entries with files in known Pi and bb roots",
            "fixture mode bounds selected sessions; database backup precedes sampling",
            "resource limits exclude files above 256 MiB compressed or decoded, records above 32 MiB, parts above 4 MiB, cases above 8 MiB of text or 10,000 parts, and text above 256 MiB per session",
            "strict output assumes the recorded direct Pi route used one provider request and explicit zero reasoning is reliable; endpoint identity, provider-side aggregation and framing are not independently verified",
            "production discovery omits database sessions without recognised responses",
            "SQLite source backups require a filesystem sandbox; sources unsafe to open read-only are excluded",
            "SQLite and file snapshots are individually consistent, not simultaneous across sources",
            "VS Code companions must be inside a selected VS Code directory or explicitly selected",
            "Pi parent paths use lexical witnesses and explicitly selected aliases of admitted files; unselected parents are not read or followed through symlinks",
            "redacted targets retain coverage rows but omit parity text",
            "duplicate response observations are resolved only within selected sessions",
            "VS Code session files and trace databases are not captured in one transaction",
            "request settings and provider serialisation are not verified; input growth and whole context are diagnostic only",
            "growth may assume cancellation of omitted retained context; no omitted payload is counted or assumed to have zero tokens",
            "Claude Code growth is blocked when an unrendered attachment has no known request boundary", 
            "Pi whole-context diagnostics may omit independently reported reasoning and unrecorded content; no usage-derived term enters predictions",
            "output minus recorded reasoning is a provider bucket difference, not proof that the remaining usage is all visible text",
            "parity is limited to selected published encodings; no independent vendor comparison or token IDs",
            "no calibrated, anchored-drift, compaction-specific or Muse/Hatch trials",
        ],
    })).map_err(|_| "writeFailed")?;
    manifest.write_all(b"\n").map_err(|_| "writeFailed")?;
    corpus
        .persist_noclobber(config.output_dir.join(CORPUS))
        .map_err(|_| "writeFailed")?;
    manifest
        .persist_noclobber(config.output_dir.join(MANIFEST))
        .map_err(|_| "writeFailed")?;
    Ok(())
}

fn verify_corpus(dir: &Path) -> Result<(), Failure> {
    private_path(dir, true)?;
    let manifest_path = dir.join(MANIFEST);
    let corpus_path = dir.join(CORPUS);
    private_path(&manifest_path, false)?;
    private_path(&corpus_path, false)?;
    let manifest: Value = serde_json::from_reader(BufReader::new(
        File::open(manifest_path).map_err(|_| "manifestReadFailed")?,
    ))
    .map_err(|_| "invalidManifest")?;
    if manifest["schemaVersion"].as_u64() != Some(u64::from(SCHEMA))
        || manifest.get("evidencePolicy").is_some_and(|policy| {
            !matches!(
                policy.as_str(),
                Some(EVIDENCE_POLICY | PREVIOUS_EVIDENCE_POLICY)
            )
        })
    {
        return Err("invalidManifest");
    }
    let expected = manifest["corpusBlake3"]
        .as_str()
        .and_then(|value| Id::from_hex(value).ok())
        .ok_or("invalidCorpusDigest")?;
    let mut input = File::open(corpus_path).map_err(|_| "corpusReadFailed")?;
    let mut hash = blake3::Hasher::new();
    std::io::copy(&mut input, &mut hash).map_err(|_| "corpusReadFailed")?;
    if hash.finalize() != expected {
        return Err("corpusDigestMismatch");
    }
    Ok(())
}

#[test]
#[ignore = "verifies the exact bytes of an existing private tokenizer export"]
fn verify_tokenizer_bench_corpus_blake3() {
    let dir = std::env::var_os("HIGHWATER_TOKENIZER_BENCH_VERIFY_DIR")
        .expect("HIGHWATER_TOKENIZER_BENCH_VERIFY_DIR must name a private export");
    verify_corpus(Path::new(&dir))
        .unwrap_or_else(|code| panic!("tokenizer corpus verification failed: {code}"));
}

#[test]
#[ignore = "exports selected local session content to a private directory"]
fn export_tokenizer_bench_corpus() {
    let path = std::env::var_os("HIGHWATER_TOKENIZER_BENCH_CONFIG")
        .expect("HIGHWATER_TOKENIZER_BENCH_CONFIG must name a private config");
    let path = PathBuf::from(path);
    private_path(&path, false)
        .unwrap_or_else(|code| panic!("invalid benchmark config path: {code}"));
    let bytes = fs::read(path).expect("cannot read benchmark config");
    let config =
        serde_json::from_slice(&bytes).unwrap_or_else(|_| panic!("invalid benchmark config"));
    // Production readers may include raw values in errors or panic messages. Do not let
    // those messages leave the opt-in exporter, including through the default panic hook.
    let hook = std::panic::take_hook();
    std::panic::set_hook(Box::new(|_| {}));
    let result = std::panic::catch_unwind(|| export(&config));
    std::panic::set_hook(hook);
    result
        .unwrap_or(Err("unexpectedExporterPanic"))
        .unwrap_or_else(|code| panic!("tokenizer benchmark export failed: {code}"));
}
