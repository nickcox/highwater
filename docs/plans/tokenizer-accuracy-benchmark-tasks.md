# Tokeniser benchmark implementation tasks

Status: implementation, final v3 public integration, full repository checks and independent final re-review passed. All initial and follow-up blocking findings are closed for the reviewed macOS workflow. The authorised macOS test in @thread:thr_9pre9pd9m5 used nine explicitly selected files at their canonical paths to check pipeline coverage. It read 298,390 source bytes and produced 148 cases and a complete 1,036-row matrix across the baseline and six candidates. All stages and isolated report-only regeneration passed. The sample had zero strict or verified encoding-parity references and only one held-out diagnostic comparison, so it supports pipeline readiness, not accuracy conclusions. Database sources and full-corpus accuracy evaluation were excluded. All subthreads used Pi, `openai/gpt-6.2-sol`, medium reasoning. The subsequent user-authorised model-aware sample completed with 12 files, 4,319 cases and 30,233 complete result rows, no worker errors, and recognised Claude/OpenAI models. It had 45 held-out diagnostic comparisons but zero strict references; the initial model gaps were explained by synthetic/error-only or unrecognised-model records, not demonstrated parser loss. No accuracy conclusions have been drawn. Linux preparation fails closed; Linux runtime and SQLite isolation remain unvalidated.

The subsequent evidence audit reused the same 12 snapshot digests and v3 components. The frozen evidence-v2 run has 4,319 cases and all 30,233 result rows, with no errors or missing rows. Held-out numeric references / composition-eligible cases were 294 / 184 for growth, 299 / 26 for output and 299 / 99 for whole context. The eligible counts under the legacy policy were 10, 22 and 13 respectively. All revised comparisons are diagnostic. There are only three held-out components, none from Codex, and no strict cases. Independent review of evidence v2 confirmed recorded-usage availability but found that the exporter treated some pairs as eligible for growth comparisons even when it could not establish whether a new attachment was missing from the rendered input. The review also found incomplete labels for cases with multiple kinds of omissions and an output-metadata revision mismatch. V3 was rerun on the same 12 snapshots, candidate roster and groups. Held-out growth retains 294 numeric references but falls from 184 to 79 composition-eligible cases (two groups). The 105 previously eligible Claude Code pairs are blocked because the attachment boundaries are unknown, not because each pair is known to contain a new attachment. Output and whole-context eligible counts remain 26 and 99. Old frozen artefacts were not rewritten. The v3 results await independent review and do not support ranking or promotion.

| Task | BB owner |
| --- | --- |
| 1. Corpus export | @thread:thr_eqmtr78ej4 – review fixes integrated; 19 Rust 1.88 fixture tests passed |
| 2. Run management | @thread:thr_pieaqqqcyn – isolation, lineage and integrity fixes integrated; both opt-in CLI/exporter regressions passed |
| 3. Metrics and reports | @thread:thr_vy7fuwidg2 – report-only validation and provenance integrated; tamper and redacted-coverage tests passed |
| 4. Candidate workers | @thread:thr_3dnfz7xvpw – offline worker builds, golden test and synthetic tests passed |
| 5. Integration | @thread:thr_mi9enp35mt – final v3 public integration, opt-in regressions and full checks passed |
| 6. Independent review | @thread:thr_4pybruv87s – final v3 re-review passed; no blockers for the authorised macOS pipeline coverage test limited to nine files |

Read the approved [design](tokenizer-accuracy-benchmark.md) first. The design is authoritative; the interfaces below make parallel implementation possible. If an interface needs to change, agree it with the parent before changing another task's files.

## Shared constraints

- Work in the existing feature-branch worktree. Do not commit, push, merge, open a PR, or spawn further agents.
- Do not change production counting, model routing or source accounting as part of this benchmark.
- Do not upload local session content, call provider APIs, expose credentials, or print raw session content in tests or reports.
- Tests use public fixtures and purpose-written synthetic text. Local full-corpus runs are opt-in and are not ordinary CI tests.
- Candidate builds/downloads are separate from runs on private data. Preserve missing counts and unsupported cases, never substitute zero.
- Do not claim complete implementation when a trial, source, adapter or statistical control is missing. Record limitations and exclusions explicitly.
- Own only the files listed for your task until integration. Other agents using this worktree may be working concurrently.
- Return changed files, validations performed, unresolved limitations and any interface changes required.

## Shared interfaces, version 1

### Exporter invocation

The main crate provides an ignored Rust test named `export_tokenizer_bench_corpus`, configured by `HIGHWATER_TOKENIZER_BENCH_CONFIG` pointing to a private JSON config. The config contains `schemaVersion: 1`, `outputDir`, optional explicitly selected source roots, optional `maxSessions`, and `seed`. Default discovery must reuse the production catalogue where feasible. Do not silently omit a source that fails; include an exclusion or failure count.

It writes `corpus.jsonl` and `export-manifest.json` below `outputDir`. The output directory and content-bearing files are private. The manifest includes stable snapshot hashes and counts, exclusions and source provenance. Inventory requires the trusted prebuilt exporter binary for fresh exports and imports: it invokes the ignored `verify_tokenizer_bench_corpus_blake3` test with `HIGHWATER_TOKENIZER_BENCH_VERIFY_DIR` to check the exact corpus bytes. Exports must declare `session-fork-copied-history-v3` and runs must declare `session-fork-copied-history-components-v3`. Older lineage-v2 exports and runs are incompatible. This is separate from `provider-usage-and-composition-v2`, the current evidence policy. Older compatible runs with no evidence policy remain readable as `provider-usage-legacy-v1`. No raw text goes to stdout.

### Corpus cases

Each JSONL object has:

- `schemaVersion: 1`, `caseId`, `sessionId`, `groupId`: opaque stable IDs, with related/copied session histories grouped conservatively.
- `trial`: `inputGrowth`, `output`, `wholeContext`, or `textParity`.
- `target`: `{provider, model, api}`, with nullable fields retaining absence.
- `harness`, `referenceTokens` (nullable integer, signed for growth), `referenceKind` and `evidence` (`strict`, `diagnostic`, `parity` or `unverified`). A numeric reference can remain available when the composition is not eligible for scoring.
- Evidence-v3 rows carry `evidencePolicy` and `usageEvidence` (bucket availability, call outcome, output accounting and reasoning state; null for parity). Reports verify these fields against frozen metadata, retain v1 and v2 semantics for legacy runs, and do not compare rows across evidence policies.
- `exclusions`: an array of stable reason codes. An excluded case is not a zero-error observation.
- `parts`: ordered objects with `id`, `kind`, `text` and `baselineTokens` (nullable non-negative integer). Text is Highwater's fixed projection, not an arbitrary JSON representation. Include raw/structured projection data separately if needed.
- Optional metadata for source completeness, accounting, content class, size and framing. The exporter records `baselineFamily`, `baselineMethod`, `baselineFallback` and `baselineProfile`; managed reports verify the exact baseline identity for each case. The export manifest documents the metadata.

Only directly computed baseline text estimates belong in `baselineTokens`. No reconciliation residuals, reported-usage-sized thinking or other use of the target count. Exclude unmeasurable content from strict trials. Absolute output/request framing uncertainty must remain visible.

### Candidate worker protocol

An executable accepts UTF-8 JSON requests framed as a four-byte unsigned big-endian byte length followed by the exact JSON bytes. It replies with the same framing. No raw corpus is passed on command lines. Set and document a frame-size limit, reject oversized/truncated frames and keep diagnostics content-free.

Request: `{schemaVersion: 1, requestId, candidate, target, text}`. `candidate` chooses one pinned adapter/profile. `target` matches the corpus shape. `text` is passed byte-for-byte, without whitespace normalisation. Where a library requires a forced family, the candidate ID identifies it explicitly.

Response: `{schemaVersion: 1, requestId, status, tokens, family, provenance, errorCode}`. `status` is `ok`, `unsupported` or `error`; `tokens` is a non-negative integer only for `ok`, otherwise null. `family`, `provenance` and `errorCode` may be null when inapplicable. Provenance identifies exact implementation/data revision. Do not claim usage accuracy from implementation parity alone.

Task 4 owns a machine-readable candidate catalogue describing executable/build steps, versions, supported targets, required assets, framing/content-count semantics and licence constraints. Missing optional assets or adapters are explicit, not silent fallbacks.

### Trial results

Runner writes `results.jsonl` with `schemaVersion`, `caseId`, `sessionId`, `groupId`, `split`, `trial`, `target`, `harness`, `referenceTokens`, `referenceKind`, `evidence`, `exclusions`, `candidate`, `status`, `predictedTokens`, `errorCode`, and timing/provenance fields where available. Optional `resamplingGroupId` identifies the connected component actually used for split assignment; bootstrap and independent-group thresholds use it, with an explicit legacy fallback to `groupId`. Components cannot span development and evaluation. Aggregate/report files never contain case text. A failed/unsupported part makes the case failed/unsupported, not a partial token sum.

The runner includes `highwater-baseline` from exported baseline counts and can run candidate workers. The common-subset scorer pairs candidates by `caseId` within trial/target/evidence strata. Report diagnostic and strict subsets separately.

Reference evidence and candidate mapping confidence are independent. Optional `mappingConfidence` (`verified`, `assumed`, `forced`, `generic`) and `diagnosticOnly` fields describe the candidate, not the reference. Generic heuristics and explicitly assumed encodings can be compared against strict recorded usage. Deliberately unrelated forced profiles may be excluded from primary ranking/promotion with `diagnosticOnly`, but the runner still records their actual counts/status. Never replace a successful diagnostic result with `unsupported` merely as a reporting policy.

## Task 1: Private corpus export and eligibility

Dependencies: none. Owner files: `src/analysis/tokenizer_bench_export.rs`, its submodules if needed, and the one test-module declaration in `src/analysis/mod.rs`. Parent has also approved adding only the `backup` feature to the existing root `rusqlite` dependency for safe WAL-consistent snapshots; no version change. Ask before other shared dependency changes.

Deliverables:

1. Production-adapter discovery/loading, including compressed and database sources, source selection and bounded fixture mode.
2. Stable snapshot handling for files and consistent read-only SQLite extraction. If a source cannot yet be safely snapshotted, exclude it explicitly rather than read inconsistent data.
3. Pre-reconciliation case extraction for strict/diagnostic input growth, output, whole context and unique text parity where supportable.
4. Correct prompt/cache accounting, failure handling, active histories, deduplication, opaque identities and conservative related-session grouping. Unknown completeness must downgrade evidence.
5. Private manifest/corpus output and explicit per-reason eligibility counts.
6. Fixture tests proving no target-derived estimates, no cache-bucket confusion, stable IDs, negative/zero growth diagnostics, source failures, privacy and grouping behaviour.

Validation: focused Rust tests and formatting. No full private corpus scan needed during development. Tell task 2 any contract details needing agreement.

## Task 2: Reproducible run management and CLI

Dependencies: shared interfaces; task 1's exporter for end-to-end operation. Owner files: `scripts/compare-tokenizers.py`, `scripts/tokenizer_bench/__init__.py`, `scripts/tokenizer_bench/cli.py`, `scripts/tokenizer_bench/runner.py`, `scripts/tokenizer_bench/corpus.py`, corresponding uniquely named tests under `scripts/tests/`.

Deliverables:

1. `inventory`, `run`, `report` CLI with the design's run-directory semantics. Use Python standard library where practical.
2. Private config/output creation, frozen manifest with corpus/candidate hashes, stable group-level development/evaluation splits, exact-text leakage control and no silent manifest refresh.
3. Explicit prepare/build stage for candidate binaries, separate from private-data execution. Reject incompatible or changed manifests/assets rather than quietly rebuilding during a run.
4. Framed-worker process management with timeouts/resource limits where supported, validation, error counts, exact UTF-8 and atomic result files. Do not inherit API credentials into third-party workers.
5. Baseline result generation and candidate result rows per shared interface. Strict cases remain distinguishable from diagnostics.
6. Synthetic tests with fake workers for reproducibility, split/group leakage, bad counts, missing results, failures, malformed frames, changed assets and content-free reports/logs.

Expose report through task 3's `generate_report(run_dir)` function. Task 3 owns its implementation; keep a clear error until available rather than implementing a duplicate.

## Task 3: Paired accuracy statistics and reports

Dependencies: shared result interface only. Owner files: `scripts/tokenizer_bench/metrics.py`, `scripts/tokenizer_bench/report.py`, corresponding uniquely named tests under `scripts/tests/`.

Deliverables:

1. Validate result rows; score only appropriate reference evidence and held-out groups by default. Keep trials and target/route/harness strata separate.
2. Bias, MAE, median/p95 absolute error, positive-reference relative errors, within-1/5/10% rates and small/zero/negative-growth diagnostics.
3. Paired common-subset comparisons, all-case coverage/failure counts, call/session/token weighting and deterministic group-bootstrap confidence intervals (2,000 rounds by default).
4. Sparse-evidence warnings and promotion checks matching the design, without overstating candidate superiority. Report known-encoding implementation parity and accuracy against provider usage separately.
5. JSON, CSV and Markdown aggregate outputs without paths, prompts or case text. Provide `generate_report(run_dir)` for the CLI.
6. Optional calibration only if it can be implemented correctly with development-only fitting and frozen held-out evaluation; otherwise label it deferred explicitly, not a hidden fit.
7. Thorough synthetic tests for exact matches, signed bias, pairing/missingness, zeros, group correlation, bootstrap reproducibility, sparse strata and privacy.

## Task 4: Isolated candidate-library workspace

Dependencies: shared worker protocol only. Owner files: all of `tools/tokenizer-bench/` (standalone Cargo workspace, lockfile, catalogue, workers, tests and its own README). Do not change root Cargo dependencies.

Deliverables:

1. Standalone Rust worker(s) implementing validated length-framed protocol and a manifest listing exact adapter/data revisions and supported families.
2. Buildable adapters for updated `tiktoken`, `tokwc`, `cortexkit-tokens` and `tokenx-rs`, using versions from the design subject to verifying availability/MSRV. Distinguish forced-family and automatic mapping.
3. Optional adapter for Hugging Face tokeniser files with pinned local assets and licence/provenance requirements. No automatic gated downloads or unverified Muse alias.
4. Account for library-added message overhead explicitly. Do not present single-message frame counts as content-only counts without documented conversion. No unknown-family silent substitutions.
5. Public synthetic edge tests, malformed/oversized protocol tests, unsupported-target tests and basic cold/warm timing hooks. Reference parity claims require actual reference tests.
6. Document any unavailable/legacy comparison controls, upstream Python ctok bridge or additional trials as deferred unless implemented and validated.

Build without session data present and without credentials. Validate the workspace independently. Do not run a full private corpus yet.

## Task 5: Integration, end-to-end validation and documentation

Dependencies: tasks 1–4 complete. Dispatch a separate Pi/GPT-6.2 Sol/medium subthread after the first four finish.

Deliverables:

1. Resolve interface mismatches with minimal changes. Ensure ownership transfers are explicit before editing another task's files.
2. Add a small public/synthetic end-to-end fixture run exercising real export, worker framing, baseline/candidate results and reporting. Assert expected exclusions and leakage controls.
3. Document actual supported trials/sources/candidates, known limitations and commands in development docs. Do not claim the whole design is implemented if stages remain deferred.
4. Add lightweight tests to appropriate repository checks without introducing private-data or network requirements. Review ignore rules and ensure local corpus/assets/results cannot be committed accidentally.
5. Run relevant Python/Rust checks and `scripts/check.sh --full` if feasible; report every failure and skip. Do not merge.
6. If the parent approves a bounded local smoke run, run it without uploads and report aggregate coverage only. Do not interpret a smoke run as the final evaluation.

Final v3 integration on macOS used seven synthetic Pi sessions, 68 exported cases and 272 result rows across the baseline and three real worker profiles. It verified a fork linked through an explicitly selected parent alias, copied-history grouping, separate groups for independent later boilerplate, and exact BLAKE3 for fresh exports and imports. Reports matched byte-for-byte after source, corpus and worker removal, and rejected incomplete results and changes to family or provenance. The 19 Rust 1.88 exporter tests and 40 opt-in Python tests passed, including file and directory aliases, unselected parent references, and redacted parity rows that retain coverage without text. Offline worker and full repository checks passed. Linux isolation was not validated. No private data was accessed during integration. See the [development guide](../development.md#local-tokeniser-benchmark) for coverage limits and deferred work.

Evidence-policy integration passed 21 Rust 1.88 exporter tests, 41 opt-in Python tests, the real-worker 272-row synthetic fixture and `scripts/check.sh --full`. It used public fixtures only and verifies that recorded references and composition eligibility are separate, that diagnostics with different confounds stay in separate strata, and that legacy reports keep their original eligibility rules. Unqualified output now retains the raw recorded bucket rather than an adjusted comparison bucket. This changes coverage metadata only and does not make the affected cases eligible. The frozen audit artefacts were not changed or regenerated during integration.

## Task 6: Independent review and acceptance

Dependencies: task 5 complete. Dispatch a separate Pi/GPT-6.2 Sol/medium subthread for review.

Deliverables:

1. Review privacy, snapshots/WAL handling, source accounting, target leakage, grouping/splits, framing, candidate mappings, unsupported cases and statistical correctness against the design.
2. Check reproducibility and test coverage; independently run focused fixture checks.
3. Report defects with file/line references and severity. Do not edit files during the initial review.
4. Parent assigns fixes to implementation owners, verifies final checks and reports ready-for-review status. No commits, merge or publish without user authorisation.
