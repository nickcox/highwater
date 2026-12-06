# Tokeniser benchmark workers

These workers are opt-in tooling for the [local benchmark](../../docs/plans/tokenizer-accuracy-benchmark.md). They are not dependencies of Highwater. They count exact input text or text already rendered by the benchmark's fixed projection. They do not render provider requests, recover missing content, estimate non-text payloads or provide reference token usage.

## Build and test

Use the benchmark CLI's `prepare` stage before exporting a corpus. It builds from declared source files and freezes the executable and any local assets under `minimal-system-files-v2`. It requires macOS `sandbox-exec` and Apple Command Line Tools; Linux preparation fails closed and the Linux runtime path has not been validated. Older preparation manifests must be recreated. Do not give session paths, a corpus, credentials, or your usual Cargo configuration to a candidate build. Private-corpus use remains blocked pending independent re-review. For manual validation, run the commands below in an isolated environment with a clean home, a dedicated Cargo cache, no session-data access and no secrets. Fetch dependencies there first (`cargo fetch --locked` and `cargo fetch --locked --manifest-path cortexkit/Cargo.toml`), then turn off network access before building or running. Run from `tools/tokenizer-bench/`:

```powershell
cargo build --locked --offline --release
cargo build --locked --offline --release --manifest-path cortexkit/Cargo.toml
cargo build --locked --offline --release --features hf-local --bin tokenizer-bench-hf-worker
cargo test --locked --offline --release --test openai_reference
python -B tests/test_workers.py -v
```

The main worker was validated with Rust 1.99.0. `tiktoken` 5.7.4 uses `u64::isolate_lowest_one`, unavailable on Rust 1.88 and unstable on the installed 1.95 toolchain. CortexKit uses `str::floor_char_boundary` (Rust 1.91 or later) and was built with Rust 1.95.0. CortexKit and tokwc pin incompatible patch versions of `unicode-normalization` (0.1.24 and 0.1.25). CortexKit has a separate Cargo workspace and lockfile so neither crate needs patching. Both binaries use the local `protocol` library. Keep both lockfiles; prepare must not regenerate them.

The tests use only public and purpose-written synthetic data. The OpenAI golden test checks counts and token IDs for three published Cookbook strings in four encodings. That is a limited known-encoding reference check, not proof of general parity, model compatibility or provider-usage accuracy. Other tests check routing, protocol, frame conversion and robustness, not parity or accuracy.

## Profiles and counting semantics

[`catalogue.json`](catalogue.json) is the v1 candidate catalogue. Its entries describe worker paths, locked build arguments and inputs, response family and provenance allowlists, default selection, mapping confidence, target filters and count semantics. Its implementation entries record crates.io checksums, release source commits, enabled features, licences and hashes of bundled vocabulary files. `enabled: false` means not selected by default. `diagnosticOnly: true` means the estimate should be labelled diagnostic even when the case's recorded evidence meets the strict criteria. Missing or unsupported counts stay missing.

| Default candidate | Supported mapping | What the count includes |
| --- | --- | --- |
| `tiktoken-openai-auto` | Explicit OpenAI and Codex route/model allowlist, with upstream model-to-encoding selection | Ordinary BPE text in `cl100k_base` or `o200k_base`. Special-token spellings count as ordinary text. No chat framing. |
| `tiktoken-gpt6-o200k-assumed` | Only explicitly listed GPT-6 IDs on the same routes | Same text count using an explicit `o200k_base` assumption. It is not a verified GPT-6 encoding. |
| `tokwc-claude-auto` | Direct Anthropic Messages route and tokwc 0.1.0's supported Claude IDs | The reconstructed single-user-message count minus the exact fixed overhead in tokwc: 11 for V4.7, 6 for V4.8 and V5, and 8 for Fable V5.1 and V5.5. The upstream boundary and whitespace rules still apply. |
| `cortexkit-claude-auto` | Direct Anthropic Messages route and an explicit Claude allowlist; uses upstream named-family rules, rejecting its fallback | CortexKit's content count already subtracts its fixed message overhead: 7 for v3, 11 for v4.7 and 6 for v5/Sonnet. Do not subtract it again. Those rules retain boundary effects (e.g. an empty v3 or v4.7 text can cost one token). Its v5 mappings do not have a distinct v5.5 profile. |
| `cortexkit-gemini3-gemma4-assumed` | Enumerated Gemini 3-series IDs on the Google Generative AI route | Uses Gemma 4 vocabulary as an explicit Gemini proxy. This cannot establish exact Gemini compatibility. |
| `tokenx-generic` | Any target, explicitly selected model-agnostic heuristic | Generic text estimate, not a tokeniser reference or automatic fallback. |

Forced families are separate, opt-in diagnostic candidate IDs. They ignore target mapping, so a count does not imply the selected encoding is appropriate for the target. The remaining CortexKit families are forced-only. The automatic candidates require known route metadata and reject aliases we have not selected, including Azure, unrelated gateways, many OpenCode routes and missing metadata. No adapter infers an encoding for Muse/Hatch. Counts grouped under `assumed` and `generic` can be compared with recorded usage when the exporter independently qualified the case. Never assume that such a comparison isolates the tokeniser from framing, reconstruction or mapping errors.

The crate licence is not always the vocabulary licence. In particular, the bundled CortexKit worker embeds Apache-licensed model assets, Kimi K2 data with Modified MIT terms and conditional attribution, and GLM-5 data that upstream describes as MIT from its model card without a release licence file. Check the upstream notices and terms before redistributing any executable or changing production dependencies. These builds are for local evaluation only.

## Local Hugging Face tokeniser file (optional)

`hf-local` is disabled by default. It builds without HTTP or Hub support. There is no bundled production asset or mapping, and the worker does not contact Hugging Face or another host. Use it only with a reviewed, locally available tokeniser file for an exact target. To opt in, provide `assets/tokenizer.json` and an `assets/hf-profile.json` such as the following template. Replace every placeholder; do not treat this example as an approved real model:

```json
{
  "schemaVersion": 1,
  "target": {"provider": "PROVIDER", "model": "MODEL", "api": "API"},
  "upstream": "UPSTREAM_REPOSITORY",
  "revision": "FULL_LOWERCASE_HEX_COMMIT",
  "sha256": "TOKENIZER_FILE_SHA256_IN_LOWERCASE_HEX",
  "license": "REVIEWED_TERMS_OR_SPDX_ID",
  "approvedForLocalBenchmark": false
}
```

Set approval to `true` only after confirming provenance, licence and exact target mapping. Add the exact `tokenizers@0.22.2/hf-local-v1/<revision>+<sha256>` to that candidate's `provenance` allowlist in the ignored `catalogue.local.json` at the workspace root before preparing it. Pass `--catalogue tools/tokenizer-bench/catalogue.local.json --candidate hf-local` to `prepare`. Do not put sensitive paths, access tokens or private metadata in the catalogue. The worker verifies the hash and compares the target triple literally before counting. It disables padding, truncation, recognition of special-token spellings as special tokens, and insertion of special tokens. Asset-defined normalisation and tokenisation still apply. `ipnext/avocado-5.17-v2` is rejected even with a local profile. Muse Spark Open remains deferred until access, licence and a direct supported identity are independently established.

## Wire protocol and timing

- Each message is a four-byte unsigned big-endian length followed by that many UTF-8 JSON bytes. The bound is 16 MiB of encoded JSON per frame, not 16 MiB of raw text. Only complete frames are processed. EOF at the start of a frame is normal. Invalid UTF-8/JSON/schema shape and oversized/truncated frames cause a content-free stderr code and exit status 2. Invalid schema version with a valid request ID gets a framed error instead.
- The v1 request requires `schemaVersion`, `requestId`, `candidate`, `target` and `text`. `requestId` is an opaque ASCII identifier up to 128 bytes (`A-Z`, `a-z`, digits, `-_.:`), not a field for text. `target` requires `provider`, `model` and `api`, each a string or explicit null. Text is passed as decoded by JSON, with no worker whitespace or Unicode normalisation before the selected library. Libraries may normalise text internally.
- The response has the v1 fields from the [task contract](../../docs/plans/tokenizer-accuracy-benchmark-tasks.md#candidate-worker-protocol). Unavailable mappings have `status: unsupported`, not a guessed count. `status: error` has no count. Diagnostics contain stable codes only. The worker suppresses Rust panic messages, attempts a framed `candidate_panic` error, then exits rather than reuse a potentially invalid engine state.
- Successful responses include `countNs` for the engine call. `engineLoadNs`, when present, measures first use of that family in this process using a fixed probe (or asset read, hash and load for Hugging Face). Some tables are shared, and the engine may initialise data the probe does not use when it first counts text that needs it. Timings exclude IPC and process startup. Use a fresh release-mode process per family for comparable cold timings. There is no worker-level text memo; dependency internals such as CortexKit's BPE piece memo and Hugging Face's model cache may still be active. These are basic timing hooks, not a cache-disabled throughput or memory comparison. Full RSS, binary-size and separate cached-session measurement are deferred.

Workers rely on their launcher to deny network access, keep the process environment free of credentials and enforce time and memory limits. The protocol's frame bound is not a memory or runtime limit. Do not expose an unsandboxed worker to private or untrusted inputs.

## Deferred comparisons

The Python ctok reference bridge, `aft-tokenizer`, `claude-tokenizer`, extra tiktoken vocabularies, additional automatic open-model or gateway mappings and gated Muse assets are not implemented. None of the candidate workers supports a distinct request-rendering, compaction, multimodal, anchored-drift or calibration trial. Text-only projections do not make those trials eligible. No private-corpus comparison or accuracy claim has been made here.
