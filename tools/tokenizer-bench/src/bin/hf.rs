use serde::Deserialize;
use sha2::{Digest, Sha256};
use std::{
    fs::File,
    io::{self, Read},
    path::Path,
    time::Instant,
};
use tokenizer_bench_protocol::{Outcome, Target, elapsed_ns, fail, run};
use tokenizers::Tokenizer;

const MAX_PROFILE_BYTES: u64 = 8 * 1024;
const MAX_ASSET_BYTES: u64 = 128 * 1024 * 1024;

#[derive(Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
struct Profile {
    schema_version: u64,
    target: Target,
    upstream: String,
    revision: String,
    sha256: String,
    license: String,
    approved_for_local_benchmark: bool,
}

struct Engine {
    tokenizer: Tokenizer,
    provenance: String,
}

fn read_bounded(path: &Path, limit: u64) -> Result<Vec<u8>, &'static str> {
    let error = |e: io::Error| {
        if e.kind() == io::ErrorKind::NotFound {
            "missing_asset"
        } else {
            "asset_read_failed"
        }
    };
    let metadata = path.metadata().map_err(error)?;
    if !metadata.is_file() || metadata.len() > limit {
        return Err("invalid_asset_size_or_type");
    }
    let mut bytes = Vec::new();
    File::open(path)
        .map_err(error)?
        .take(limit + 1)
        .read_to_end(&mut bytes)
        .map_err(error)?;
    if bytes.len() as u64 > limit {
        return Err("invalid_asset_size_or_type");
    }
    Ok(bytes)
}

fn lower_hex(value: &str, len: usize) -> bool {
    value.len() == len
        && value
            .bytes()
            .all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b))
}

fn descriptive(value: &str) -> bool {
    !value.trim().is_empty() && value.len() <= 256 && !value.chars().any(char::is_control)
}

fn load_profile(path: &Path) -> Result<Profile, &'static str> {
    let bytes = read_bounded(path, MAX_PROFILE_BYTES)?;
    let p: Profile = serde_json::from_slice(&bytes).map_err(|_| "invalid_asset_profile")?;
    if p.schema_version != 1
        || !p.approved_for_local_benchmark
        || !p.target.is_valid()
        || p.target.provider.is_none()
        || p.target.api.is_none()
        || p.target.model.as_deref().is_none_or(|model| {
            model
                .rsplit('/')
                .next()
                .is_some_and(|s| s.eq_ignore_ascii_case("avocado-5.17-v2"))
        })
        || !(lower_hex(&p.revision, 40) || lower_hex(&p.revision, 64))
        || !lower_hex(&p.sha256, 64)
        || !descriptive(&p.upstream)
        || !descriptive(&p.license)
    {
        return Err("invalid_asset_profile");
    }
    Ok(p)
}

fn load_engine(p: &Profile, path: &Path) -> Result<Engine, &'static str> {
    let bytes = read_bounded(path, MAX_ASSET_BYTES)?;
    if format!("{:x}", Sha256::digest(&bytes)) != p.sha256 {
        return Err("asset_sha256_mismatch");
    }
    let mut tokenizer = Tokenizer::from_bytes(bytes).map_err(|_| "invalid_tokenizer_asset")?;
    tokenizer.with_padding(None);
    tokenizer
        .with_truncation(None)
        .map_err(|_| "invalid_tokenizer_asset")?;
    // In tokenizers this setting means tokenise the spelling instead of matching it as a special token.
    tokenizer.set_encode_special_tokens(true);
    let provenance = format!("tokenizers@0.22.2/hf-local-v1/{}+{}", p.revision, p.sha256);
    Ok(Engine {
        tokenizer,
        provenance,
    })
}

fn asset_failure(code: &'static str) -> Outcome {
    if code == "missing_asset" {
        Outcome::unsupported(code)
    } else {
        Outcome::error(code)
    }
}

fn main() {
    let args: Vec<_> = std::env::args_os().skip(1).collect();
    let [profile_path, asset_path] = args.as_slice() else {
        fail("expected_profile_and_asset_paths");
    };
    tokenizers::utils::parallelism::set_parallelism(false);
    let mut profile = None;
    let mut engine = None;
    run(move |req| {
        if req.candidate != "hf-local" {
            return Outcome::unsupported("unknown_candidate");
        }
        let start = Instant::now();
        let profile = match profile.get_or_insert_with(|| load_profile(Path::new(profile_path))) {
            Ok(profile) => profile,
            Err(code) => return asset_failure(code),
        };
        if req.target != profile.target {
            return Outcome::unsupported("unsupported_target");
        }
        let cold = engine.is_none();
        let engine = match engine.get_or_insert_with(|| load_engine(profile, Path::new(asset_path)))
        {
            Ok(engine) => engine,
            Err(code) => return asset_failure(code),
        };
        let load_ns = cold.then(|| elapsed_ns(start));
        let start = Instant::now();
        let Ok(encoded) = engine.tokenizer.encode_fast(req.text.as_str(), false) else {
            return Outcome::error("tokenizer_encode_failed");
        };
        Outcome::ok(
            encoded.len() as u64,
            "hf-local",
            &engine.provenance,
            elapsed_ns(start),
            load_ns,
        )
    });
}
