# Local tokeniser accuracy benchmark

## Goal and scope

Compare Highwater's current token estimates with candidate Rust libraries on real sessions already on this machine. Identify improvements by model family, provider route and content type, rather than select one library from a single overall score.

This is a test design, not a completed benchmark. The inventory below was read locally on 5 December 2026. Trials A to F send no session content to an external service. Trial G, added later, sends reviewed text samples to provider token-counting endpoints. Candidate performance and accuracy claims still need independent verification.

The benchmark must answer:

1. Which candidates count known text encodings correctly?
2. Which candidates better predict recorded provider usage on comparable requests?
3. Are differences caused by the counting engine, model mapping, request rendering or missing transcript content?
4. Which currently unsupported models can receive better estimates?
5. What runtime, memory, dependency and licensing costs accompany an improvement?

Offline session data cannot establish an exact token count for every individual item. Report that limitation rather than manufacture item-level reference counts from whole-request usage.

## Available local corpus

Inventory figures count raw files or records, not unique successful model calls. Branches, streamed assistant records, copied histories, errors and repeated response IDs must be resolved before scoring.

| Source | Observed data | Useful coverage |
| --- | --- | --- |
| `~/.pi/agent/sessions` | 156 JSONL files, about 503 MB | Approximately 22,000 assistant records with usage; mostly OpenAI, with 717 Claude Opus 5.5 records under two spellings. Pi records system and tool context. |
| `~/.claude/projects` | 69 JSONL files, about 395 MB | Approximately 39,000 assistant records; mostly Opus 5.5, plus Fable 5.2, Opus 5 and small Sonnet/Haiku samples. Includes synthetic error records. |
| `~/.codex/sessions` | 339 compressed JSONL files and one uncompressed file | OpenAI sessions; reuse production decompression and inherited-history handling. |
| `~/.local/share/opencode/opencode.db` | Existing database; directory about 4 GB | Legacy message table alone contains thousands of OpenAI and Claude responses and 3,381 Gemini 3.1 Pro responses. Also small DeepSeek V4, Kimi K2.6, MiniMax M2.5, GLM, Qwen and other samples. Inventory modern session tables separately. |
| `~/.copilot/session-state` | 13 JSONL files | Additional routes, subject to availability of per-call usage. |
| VS Code user storage | Directory exists | Discover sessions and trace databases through the existing adapter; coverage not yet counted. |
| Downloaded Muse/Hatch export | 1,403 items and seven checkpoints | Exploratory compaction validation only; ordinary per-call usage is absent. |

The full discovery pass must also include archives, configured source roots and subagent sessions supported by the production readers. Do not infer that a small family has adequate evidence merely because its model name occurs.

## Candidate matrix

Freeze exact crate versions, features, vocabulary hashes and upstream commits in a benchmark manifest and lockfile. Recheck availability when implementing; these versions are the research starting point.

| Candidate | Purpose |
| --- | --- |
| Current Highwater | Production baseline: `tiktoken` 4.1.2, ctok port at `8c43ffd`, existing model mapping and character fallback. |
| Updated upstream ctok | Diagnostic reference: determine whether vocabulary or normalisation updates improve the current port. Python reference execution is acceptable in this offline experiment, not as a production dependency. Pin the full commit. |
| `tokwc` 0.1.0 | Alternative Rust ctok implementation and newer Claude counting profiles. |
| `cortexkit-tokens` 0.2.0 | Alternative Claude implementation and model families currently using a character estimate, especially Gemini. |
| `tiktoken` 5.7.4 | Updated OpenAI implementation and additional published model vocabularies. Enable and record only the required features. |
| Hugging Face `tokenizers` | Published tokeniser files for matched open models; independent reference for compatible vocabularies. Pin crate version, upstream tokeniser revision and files. |
| `tokenx-rs` 0.1.0 | Candidate replacement for the generic fallback, not a reference count. |
| `aft-tokenizer` 0.69.0 and `claude-tokenizer` 0.3.0 | Optional comparison controls. Do not assume that their Claude names imply modern-model compatibility. |

Initially omit additional OpenAI speed-focused crates unless investigating performance. Equal counts for the same encoding cannot improve accuracy, although they may improve runtime.

Muse Spark Open is an optional, gated candidate. Run it only after authorised access and licence review. Treat its relationship to `ipnext/avocado-5.17-v2` as unverified, not an automatic model mapping.

## Architecture and reproducibility

Create an isolated Rust benchmark workspace under `tools/tokenizer-bench/`, with its own lockfile. Invoke candidate versions in separate worker executables when dependency versions conflict. Do not change production tokenisation to accommodate an experiment.

Add a private, opt-in export in the main crate, extending the approach in `src/analysis/usage_export.rs`. Reuse source discovery, readers, normalised usage and context reconstruction. Export before analysis adds usage-derived estimates. Workers communicate over length-framed messages so embedded newlines, NULs and Unicode separators survive unchanged.

Use three separate inputs for each trial:

- Engine input: an identical byte-for-byte text for every compatible engine.
- Projection input: structured content rendered by a fixed, versioned Highwater projection.
- End-to-end input: structured content with a candidate's own documented model mapping and rendering, where supported.

A candidate lacking rendering is eligible for the engine/projection trials, not assigned invented end-to-end support. Store the selected family and the reason for its selection on every result. Forced-family diagnostics must not be confused with automatic model selection.

Record source file hashes, database snapshot identity, selected branch, response IDs, call/context fingerprints, renderer version, exclusions, random seed, split assignment and all configuration. Result identifiers use a local keyed digest; paths, prompts, tool arguments and previews do not appear in the aggregate report.

For live files, copy a stable complete prefix into private benchmark storage, detect changes during copying, and retry or skip unstable files. Use SQLite's backup API from a read-only source connection for a consistent database copy including WAL state. Do not use `immutable=1` on a live database or copy the database file alone.

Retain an immutable local manifest so different candidates see the same snapshot. Never modify the originals. Builds may fetch dependencies separately; the actual benchmark runs without network access or credentials. Use restrictive permissions for private exports. Keep content only in memory or private temporary storage when possible; disable content-bearing panic/debug logs. Do not run third-party build scripts while session data or API credentials are exposed. Do not commit private data or add the local benchmark to ordinary CI.

## Reference evidence and trials

### A. Known-encoding implementation parity

Extract unique text from local user messages, assistant messages, tool arguments and tool results. Preserve original UTF-8, whitespace and ordering. Keep raw text and rendered tool-call text as different case types.

For models with a verified published encoding, compare candidate token counts and, where available, token IDs against a pinned vendor tokeniser or independently validated published tokeniser configuration. An encoding selected by assumption, such as Highwater's current GPT-6 mapping, is not a verified model reference.

For reconstructed Claude counts, comparison with Python ctok is implementation parity only. It is not independent evidence of agreement with Anthropic. Add existing recorded API fixtures from `fixtures/tokenization/` as a separate external-evidence suite, with provenance and training/mining status.

This trial can use text without provider usage, but must label these results as parity, not real-request accuracy. OpenAI reference implementations are optional benchmark tooling, not new runtime dependencies.

### B. Recorded output usage

Select successful responses whose complete output is recorded and whose usage can be related to that output. Compare rendered output estimates with the matching provider output bucket.

The strict subset excludes hidden or summarised reasoning, tool calls, images, audio, video, built-in provider tools, aggregated multi-step responses, incomplete streams and unknown output/reasoning relationships. Prefer explicit zero reasoning and a complete plain-text reply. If recorded reasoning can be subtracted under a verified accounting rule, report those cases as a separate subset, not the strict reference.

Preserve model-added framing as an unresolved residual unless independently established. Do not fit an offset on the evaluation data. Output trials test output behaviour, not automatically how the same text is counted on later input.

### C. Consecutive-request input growth

This is the primary real-session accuracy trial for incomplete transcripts.

For consecutive successful calls on the same provider, model and API, define:

`observed_growth = reported_prompt(current) - reported_prompt(previous)`

`predicted_growth(candidate) = sum(estimated tokens of newly added context)`

Use the total input including cache reads and writes, under the source's verified accounting policy. Never compare an uncached-input bucket with full context. Missing counters remain missing.

The strict subset requires:

- No compaction, reset, branch transition, inherited-call duplication or dropped/rewritten context.
- No changes to the system prompt, tool definitions, tools made available through tool search or request settings that affect rendering.
- No images, documents, audio, video or other unmeasured payloads.
- No provider-managed web search or other aggregated internal steps.
- No retry, failed-attempt placeholder, cumulative-only usage or uncertain call boundary.
- No unmeasurable retained reasoning changes.
- Recorded positive prompt totals on both calls and at least one added item.

Exclude pairs from the strict subset when stability cannot be verified. Separate Pi's stronger recorded-context evidence from Claude Code and OpenCode, where hidden context can still change. Record evidence quality with each pair.

Keep zero and negative observed growth for diagnostic reporting; do not discard them based on the candidate's error. Percentage error is undefined or misleading at zero and unstable on small deltas, so use absolute-token errors there. A semantic strict-subset rejection needs a recorded reason, not just an unexpected usage difference.

First score uncalibrated predictions. Then, as a secondary diagnostic, fit per-kind coefficients and per-tool-round-trip overhead on development sessions only. Use a numerically stable least-squares solver, check rank and conditioning, and do not fit unsupported terms. Evaluate the frozen fit on held-out sessions. Publish raw and calibrated results separately. A fitted coefficient near one is not itself an accuracy score.

### D. Whole-request and context-drift checks

Compare unreconciled context estimates with provider prompt totals, stratified by completeness. Pi's recorded system/tool context is the strongest starting point, but recorded context is not proof of exact API serialisation.

Disable Highwater's `unrecordedContext` inference, usage-sized thinking items and any other target-derived estimate in the primary accuracy trial. Otherwise a candidate can appear accurate by reusing the value being predicted. A secondary hybrid trial may hold independently measured reasoning constant across candidates; disclose its contribution and never describe it as text tokeniser accuracy.

For incomplete transcripts, optionally anchor a constant hidden-context residual at the first development/segment call and score later calls only. Do not score the anchor, recompute it at every call, or call these absolute counts. Report this as drift after an anchor, separately from raw error. The same anchor procedure applies to every candidate.

Keep request rendering fixed when comparing engines. In a separate trial vary one component at a time: model-family mapping, tool-call rendering, message framing, and image estimation. Report content-only and framing-inclusive estimates separately. Do not subtract a guessed single-message overhead from a whole session.

### E. Compactions and unsupported formats

Score compaction calls and post-compaction requests separately from ordinary requests. Validate retained history, summary placement and any changes to which tools are available before interpreting token residuals.

The Muse/Hatch checkpoint counters are provisional evidence only. Establish whether they are provider measurements or runtime estimates, what context they include, and which model produced them. Until then use them for consistency checks, not ranking, fitting calibration, or validating a Muse tokeniser alias. Inferred ordinary calls without usage cannot contribute accuracy scores.

### F. Robustness and performance

Build a small synthetic suite for empty text, long whitespace, CRLF, combining characters, CJK, emoji, non-Latin scripts, long digits, code, JSON escaping, special-token spellings, private-use characters and control characters. Include large repetitive and non-repetitive tool results.

Synthetic cases without an independent reference measure robustness, not accuracy. Record errors, panics, timeouts and unsupported inputs. A failure is not a zero-token prediction.

Measure release-mode cold load, warm counting throughput, peak resident memory and binary/vocabulary size in isolated processes on identical hardware and thread limits. Turn memoisation off for engine throughput, then measure representative cached session analysis separately. Exclude process startup and IPC from warm engine timing and report them separately.

### G. Provider token-count references

Added on 6 December 2026, after the first private runs. Trials B to D compare candidates with recorded session usage. That usage covers the whole request, and the sessions do not record all of it: hidden system prompts, request formatting, reasoning and some attachments end up in the residual. The first runs found too few comparable cases and independent groups to rank any candidate (see the revision 3 evidence audit). Trial G becomes the primary accuracy trial. Trials B to D become a second-stage check that a candidate's advantage still holds on real requests.

Each provider has an endpoint that counts the tokens in a request without running the model:

| Provider | Endpoint | Known facts | To confirm with test calls |
| --- | --- | --- | --- |
| Anthropic | `POST /v1/messages/count_tokens` | Free, rate limited | Rate limit for this account; which models in the local sessions it still accepts |
| Google | Gemini `models.countTokens` | Free, rate limited | Rate limit; which Gemini models it accepts |
| OpenAI | `POST /v1/responses/input_tokens` | Returns `input_tokens`; the count includes formatting tokens for roles and message boundaries | Whether calls are billed; rate limit; whether it accepts every GPT model in the sessions |

**Keys.** The keys are in `target/tokenizer-bench/provider-keys.env`, which git ignores and only the owner can read. Only the step that calls the endpoints reads this file. Candidate workers never receive the keys and keep running without network access. Keys never appear in arguments, logs, manifests or reports.

**Test calls before implementation.** Use synthetic text only. For each provider: confirm the key works; count an empty or one-character request several times to check the fixed overhead is stable; count a few known strings to check that subtracting that overhead gives the text's own count; read rate-limit response headers; and try each model ID found in the local sessions. For OpenAI, check the account's usage page after the calls to find out whether counting is billed. Update this section if a result differs from the plan.

Results of the first test calls, 6 December 2026:

- **Anthropic** rejected every count with "credit balance is too low", although counting itself is free. The account needs a credit balance before the endpoint works. Listing models worked.
- **OpenAI** accepted all 14 GPT models from the sessions. The empty string is rejected. A one-character request is 7 tokens on GPT-5.x and GPT-6.x and 8 on GPT-4o and GPT-4.1, the same on every repeat, and longer texts add exactly one count per added token. The fixed overhead is therefore 6 or 7 tokens. No rate-limit headers were returned. Billing is not yet known.
- **Gemini** accepted Gemini 3.1 Pro preview and 3.5 Flash. Gemini 3 Pro preview is retired (it appears in 4 session records). The empty string counts as 1 token, and longer texts add exactly one count per added token.
- On the synthetic texts, all GPT models gave the same counts once the overhead was subtracted, and the two Gemini models gave the same counts as each other.

**Samples.** The existing frozen corpus comes from only 12 source snapshots, which is too few sessions per model. Make a new export with the existing exporter from a larger explicit selection of local sessions, chosen to cover as many models as possible, and draw text samples from it. The maintainer approved using local session text for this trial on 6 December 2026, subject to the check below. Stratify by content kind (user prose, assistant replies, tool results, code, JSON, shell output, non-Latin scripts, whitespace-heavy text) and by size. Deduplicate identical texts. Take at most 50 samples from any one session so one large session cannot dominate. Send only the sample text. Paths, session identifiers and other metadata stay local.

**Secret and personal information check.** Before anything is sent, scan every sample locally for:

- known API key and token formats, private keys, passwords in connection strings, and long high-entropy strings;
- email addresses, phone numbers, street addresses and payment card numbers.

Drop flagged samples rather than edit them, because editing would change the token count. Report how many samples each rule removed. Pattern scanning cannot reliably find personal names or confidential business details, so the maintainer reviews a summary and a random set of at least 50 approved samples before the first upload. Record that approval and the approved sample set's digest in the run manifest. A later run with a different sample set needs a new review.

**Counting.** Send each sample as the only content of a minimal single user message, with no system prompt or tools. The reference count is the endpoint's count minus the empty-request count for the same model. Candidates count the same sample text with no added formatting. Store each reference with the sample digest, model, endpoint, overhead value and date in the private run folder. A rerun or report reuses the stored references and does not call the endpoints again.

**Models.** Count every model in the local sessions that an endpoint still accepts, plus each provider's current models. Record any model an endpoint rejects. If models give identical counts for every sample, report them together as one tokeniser and say which models were in the group.

**Candidates.** For each model, compare Highwater's current estimate, the character fallback, and every candidate with a mapping for that model, whether automatic or assumed. Report assumed mappings separately. Upstream ctok runs here too, because this trial can show whether its newer vocabulary is more accurate than our port.

**Metrics.** For each model or tokeniser group, report the exact-match rate, signed bias, MAE, median and p95 absolute error, and relative error, by content kind and size. Bootstrap by session, because samples from one session are related.

**First results, 6 December 2026.** 2,202 approved samples from 63 sessions in 59 independent groups, from a new export of 80 local sessions. 198 selected samples were dropped by the secret and personal information check. Every model listed below counted all 2,202 samples, except GPT-4o and GPT-5.5 at first (200 each), later completed. OpenAI's counting endpoint showed no usage charge. Gemini 2.5 models and Gemini 4 Argon rejected `countTokens`. Models that gave identical counts on every sample:

| Tokeniser group | Models | Best candidate (exact matches, MAE in tokens) | Highwater today |
| --- | --- | --- | --- |
| GPT | 20 models: GPT-4o, GPT-4.1, GPT-5 to 5.6 (including mini and Codex variants), GPT-6, 6.1 and 6.2 (Sol, Astra, Luna and Terra) | `o200k_base` in every implementation (100%, 0) | Same (100%, 0) |
| Claude 4.5 and 4.6 | Haiku 4.5, Sonnet 4.6, Opus 4.6 | Highwater's v3 port (100%, 0); CortexKit v3 is 86.7%, 1.01 | Same |
| Claude Opus 4.7 | Opus 4.7 | Highwater, tokwc and CortexKit v4.7 (100%, 0) | Same |
| Claude 4.8 and 5 | Opus 4.8, Sonnet 5, Fable 5 | Highwater's v4.8 port and tokwc v4.8 (100%, 0) | Same |
| Claude 5.1 and 5.5 | Opus 5, Opus 5.5, Sonnet 5.5, Haiku 5.5, Fable 5.1, Fable 5.2 | tokwc v5.5 and CortexKit v5 (100%, 0) | v4.8 port (99.5%, 0.01; 11 samples off by one token) |
| Gemini 3.x | 3 Flash preview, 3.1 Pro preview, 3.1 Flash Lite, 3.5 Flash, 3.5 Flash Lite, 3.6, 3.7 and 3.8 Flash | CortexKit with the Gemma 4 vocabulary (97.3%, 1.44) | Characters ÷ 4 (2.0%, 211) |
| Gemini 4 | Carbon, Hydrogen, Neon | CortexKit with the Gemma 4 vocabulary (27.8%, 18.4; errors mostly in code, shell output and whitespace) | Characters ÷ 4 (2.0%, 208) |

`tokenx-generic` was not better than characters ÷ 4 on every group: lower MAE for Claude and Gemini, higher for GPT, with large bias throughout. Aggregates are in the private run folder `target/tokenizer-bench/trial-g/counts-001/analysis-full.json`.

**When the comparison is complete.** A per-model conclusion needs at least 1,000 approved samples from at least 20 sessions. If a model's sessions cannot provide that, report its result as exploratory. A candidate counts as better than the current estimator for a model when the paired 95% confidence interval shows lower MAE, the relative MAE reduction is at least 10% (as in the decision rules below), and no content kind has a materially worse p95. These thresholds are fixed before any reference counts are collected. The candidate must then not do worse than the current estimator on the held-out cases of trials B to D, and must meet the performance, dependency and licence gates below before it is proposed for production.

## Sampling and statistical analysis

1. Inventory all sources through production readers. Count unique calls, sessions, evidence-qualified trials and exclusions by harness/provider/API/model, not just raw records.
2. Resolve active branches and response duplicates; distinguish legitimate independent repeats from copied parent histories. Group related forks/subagents and shared inherited histories so they cannot cross evaluation splits.
3. Freeze one eligible corpus before running candidates. Use paired cases: each comparison uses the same inputs and reports unsupported/failed cases separately. Publish both common-subset accuracy and overall coverage so a candidate cannot win by rejecting difficult cases.
4. Assign connected session/history groups to 70% development and 30% evaluation with a fixed seed, stratified by family where possible. Keep all calls from one group together. Exact duplicate texts used for fitting cannot cross splits. Add project-held-out checks where there are enough independent projects. If grouping leaves too few independent groups, report insufficient evidence rather than force a split.
5. Use all eligible held-out calls for request scoring. For isolated text tests, use deterministic unique-text sampling with quotas by family, harness, item kind, size and script. Do not silently omit very large payloads; give them a separate resource-bounded trial.
6. Report signed bias, MAE in tokens, median and p95 absolute error, and relative error for positive reference counts. Include rates within 1%, 5% and 10%. Publish results by size, especially small-growth steps. Include failures and coverage denominators.
7. Publish call-weighted, session-weighted and token-weighted results. The largest Opus session must not determine every conclusion. Keep per-family results primary; an overall macro-average is secondary.
8. Use paired session-group bootstrap confidence intervals, at least 2,000 rounds, for differences from the baseline. Calls within a session are correlated. Flag sparse families; fewer than 10 independent groups or 200 eligible cases is exploratory, not a promotion recommendation.
9. Record how many comparisons were made and avoid ranking candidates by tiny differences across many sparse subsets. Freeze primary comparisons before evaluating the held-out data.

## Decision rules

Decide per model family and route. Proposed promotion gates:

- Zero unexpected known-encoding parity failures. Explain every intentional difference, including special-token and frame treatment.
- At least 95% of baseline-eligible cases supported, with all new gaps explained. Report a newly supported family's coverage even when there is no existing model-specific baseline.
- At least 10 independent evaluation groups and 200 eligible cases for a general accuracy claim.
- A paired 95% confidence interval supporting lower primary MAE, a practically useful reduction (initial target: at least 10% relative MAE), and no material p95 regression in adequately sampled strata. Report absolute improvements too; a fraction of a token does not justify a major dependency change.
- No silent fallback, accounting change, content upload or new licence obligation without review.
- Performance and memory acceptable on the actual local corpus; investigate regressions over 20% before promotion.

If candidates disagree but evidence is insufficient, retain the current estimator and publish the uncertainty. Do not use reference parity or provider marketing accuracy as a substitute for measured references. Provider token-count endpoints (trial G) are measured references; the general accuracy gate above applies to them as samples from at least 20 sessions, as described in that trial.

## Deliverables and implementation order

1. **Inventory and eligibility report.** Counts and exclusions, supported family mappings, snapshot manifest and private-data policy. Stop here if there is insufficient reference evidence for a proposed comparison.
2. **Baseline runner.** Generalise the usage exporter, validate prompt accounting, disable reconciliation, and reproduce baseline results without fitting. Add synthetic tests proving that cache buckets, missing values and target-derived estimates cannot distort scores.
3. **Candidate workers.** Pin versions and data. Add engine parity and model-mapping trials before request-level ranking.
4. **Frozen evaluation.** Run strict output and growth trials first, then whole-context, anchored drift, compaction and multimodal diagnostics.
5. **Local report.** JSON/CSV metrics plus a Markdown summary with per-family decisions, confidence intervals, coverage, exclusions, performance and unresolved questions. Keep raw private cases outside version control.
6. **Provider token-count references (trial G).** Added after the first private runs. Test calls, a new export, the secret and personal information check with maintainer review, endpoint counting, then a report against the completion thresholds in trial G. Then rerun trials B to D only for candidates that pass.
7. **Regression protection.** Add public or purpose-written edge cases and a small non-sensitive golden suite to CI. Private local runs stay opt-in. Any production change updates tokeniser profile versions, provenance and relevant pinned expectations deliberately.

Suggested user-facing entry points, to implement later:

```powershell
python scripts/compare-tokenizers.py inventory --output target/tokenizer-bench/run-001
python scripts/compare-tokenizers.py run --manifest target/tokenizer-bench/run-001/manifest.json
python scripts/compare-tokenizers.py report --run target/tokenizer-bench/run-001
```

The manifest pins dependencies and corpus selections; `run` must not refresh either silently. Rerunning a report must not reread live sessions.

## Existing code to reuse and limitations to fix

- `src/analysis/usage_export.rs`: existing local loading and consecutive-call export, currently Claude/Pi and Claude Code only. The exporter needs source snapshot and branch identifiers, response IDs, call and context fingerprints, and renderer versions. It also needs target and route checks, exclusion evidence and pre-reconciliation payloads.
- `scripts/measure-claude-usage.py`: useful per-kind diagnostics, but currently scores fitted predictions on the same observations, bootstraps individual steps, drops non-positive growth and omits session identities. Do not use that method as the candidate ranking metric.
- `scripts/check-claude-tokenizer-parity.py`: useful local-text and edge-case corpus plus recorded API fixtures. Keep implementation parity distinct from provider accuracy.
- `src/analysis/tokenization/`: reuse payload projection and profile provenance without allowing one candidate to alter another candidate's inputs.
- Production source adapters: reuse accounting, compressed-file support, active-branch selection and inherited-history handling. Report parser failures and unsupported schema versions explicitly rather than skipping them silently.
