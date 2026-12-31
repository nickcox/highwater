# Highwater data semantics

What Highwater reads, what it calculates, which usage figures come from providers, and how it keeps missing values apart from zeros. For using the interface, see the [user guide](user-guide.md).

The viewer's HTTP endpoints are internal and can change with the viewer. For scripts, use the [CLI and its JSON formats](report.md#json).

## Tokenisation

Highwater counts tokens locally, without network access. With `--tokenization auto`, the default, it uses:

- the pinned `o200k_base` or `cl100k_base` tokeniser for recognised OpenAI model families;
- a provider's own serialisation estimate where one is documented, as for [Claude models](#claude-models) and [Gemini models](#gemini-models);
- a versioned estimate from the number of Unicode characters for any other model.

GPT-6 models on OpenAI, OpenAI Codex and GitHub Copilot's OpenAI Responses route use `o200k_base`. OpenAI has not published which encoding GPT-6 uses, but on 6 December 2026 OpenAI's token-counting endpoint agreed with `o200k_base` on every one of 2,202 text samples from local sessions, for GPT-6, 6.1 and 6.2 as for GPT-4o and GPT-5. Item counts are estimates either way.

`--tokenization strict` reports models it cannot count instead of falling back to the character estimate, `heuristic` uses the character estimate for everything, and `off` turns token counting off. `--perf-diagnostics` prints how long each stage took and how many operations it ran, without any session content.

### Estimate quality and profile comparisons

The information button beside **Estimates** explains the rating, how Highwater counted tokens and any known gaps, such as system instructions the agent didn't record. **Estimates: unavailable** means the River uses placeholder sizes. Otherwise Highwater uses the first applicable rule:

1. For each call with known request framing, Highwater adds the framing to the estimated visible context. It divides the absolute difference from reported input by reported input. It uses the median of these percentages if available. Calls with missing or zero reported input don't contribute.
2. Otherwise, Highwater compares the River's estimated context with positive reported input where it has complete usage and a token estimate for a single request. It divides the [unreconciled input](viewer-reference.md#read-the-markers-and-scale) by reported input and takes the median. Here an estimate above reported input gives a gap of zero.
3. With neither comparison, any character-count estimate gives **rough**. Otherwise, complete coverage using only the model tokeniser gives **good**. All remaining cases give **partial**.

For either comparison, the rating is **good** up to and including 2%, **partial** above 2% up to and including 10%, and **rough** above 10%.

An item's **Diagnostics** shows **Profile estimates** only when at least two profiles have numeric estimates. The gap between the largest and smallest must be at least 10 tokens and at least 5% of the largest estimate.

### Claude models

Anthropic publishes no tokeniser for Claude 3 or later. Highwater counts Claude models with a Rust port of [ctok](https://github.com/sanderland/ctok) (MIT, commit `8c43ffd`), which reconstructs each tokeniser generation from `count_tokens` measurements. The vocabularies are in `data/tokenization/`, converted by `scripts/convert-ctok-vocabulary.py`. The v5 generation's trailing whitespace rule is from [tokwc](https://github.com/hourianto/tokwc) 0.1.0 (MIT). On 6 December 2026, the port's counts matched `count_tokens` exactly on all 2,202 text samples from local sessions, for each of the 13 Claude models listed below.

| Topic | Rule |
| --- | --- |
| Matching | A model is matched by its ID whichever provider served it (Anthropic, GitHub Copilot, Bedrock, Vertex and others), after removing route prefixes and suffixes such as `anthropic/`, `us.anthropic.`, `@…`, `-v1:0` and a trailing date. Claude 3 to Opus 4.6 use `ctok-claude-v3`; Opus 4.7 uses `ctok-claude-v4.7`; Opus 4.8, Sonnet 5 and Fable 5 use `ctok-claude-v4.8`; Opus 5 and 5.5, Sonnet 5.5, Haiku 5.5 and Fable 5.1 and later use `ctok-claude-v5`, which is `ctok-claude-v4.8` except that trailing spaces, tabs and newlines cost nothing. A Claude model these rules don't cover (for example Opus 6) uses `ctok-claude-v5` with the rule `assumed-latest-claude-ctok`, and the interface says the model has not been measured. Models before Claude 3 keep the character estimate. The method is `apiSerializationEstimate`. |
| Counts | Each item is counted as the content of one message. The fixed tokens Anthropic adds per message (7, 11, 6 or 8 depending on the model) are not added, because Highwater does not know how items are grouped into messages. `scripts/check-claude-tokenizer-parity.py` checks that the port counts exactly as Python ctok does, on ctok's test texts and optionally on local Claude Code texts. |
| Tool calls | A tool call is counted in the form Claude models read it: `<invoke name="…">`, one `<parameter name="…">value</parameter>` line per argument with string values unescaped, and `</invoke>`. Arguments that are not a JSON object are counted as recorded. Counting the arguments' JSON text instead would overestimate them by about 15%, because of the escaping. |
| Thinking | Anthropic keeps a response's thinking in later requests and bills it as input, although a transcript records it only as a summary or not at all. When a response reports its reasoning tokens (Claude Code's `usage.output_tokens_details.thinking_tokens`, or Pi's reasoning count on Claude models), the thinking becomes a separate context item of kind `thinking`, sized by that count (method `reportedUsage`), and the recorded thinking text is no longer counted in the response item. OpenCode records no reasoning count for its Claude messages, so it has no thinking items. Opus 4.5 and later, Sonnet 4.6 and later, Haiku 5.5 and later, and the Fable and Mythos models keep thinking from all earlier turns; earlier models keep it until the next user message. For a call to a different model, the item counts 0 tokens with the note `thinkingNotReadByModel`, because a model does not read another model's thinking. |
| Images | An image whose width and height can be read from its recorded data (PNG, GIF, WebP or JPEG, in Claude Code, Pi, and OpenCode `data:` URLs) is counted using Anthropic's documented rule. Highwater scales the image down to the limit on its longer side if needed, then divides width × height by 750 and applies the token cap. For models using `ctok-claude-v3`, including Opus 4.6 and Sonnet 4.6, those limits are 1,568 px and about 1,600 tokens. For models using `ctok-claude-v4.7`, `ctok-claude-v4.8` or `ctok-claude-v5`, including Opus 4.7 and Sonnet 5, they are 2,576 px and 4,784 tokens. The estimate is partial, with the note `estimatedImageSize`. An image whose size cannot be read stays an `[image]` placeholder, as do images for other models. |
| Unrecorded request content | Claude Code and OpenCode do not record the system prompt or tool definitions they send, Codex does not record its built-in tool definitions, and Copilot does not record any of its tool definitions. So Highwater adds an **Unrecorded request context** item (kind `unrecordedContext`) at the first call that reports its input, and again at the first such call after each compaction, each change of model and each Codex response that ran web searches. Failed attempts, such as Claude Code's `<synthetic>` error messages, never reached a model and are skipped. The item is that call's reported input less the estimates of its other items, with the method `reportedUsage` and the note `inferredFromReportedUsage`. It is approximate when one of those estimates is partial, and is left out when the difference is not positive. It stays in context to the end of its segment, so the reported-input comparison is zero at the call where it was measured and then shows how the context drifted from the reported input after that. Pi records its system context and gets no such inferred item (see [Pi system context](sources/pi.md#system-context)). |
| Accuracy | `scripts/measure-claude-usage.py` fits the growth in each call's reported prompt size against the estimates of the items it adds, with image tokens as their own term. On the local sessions measured when this was written, Pi's Claude sessions had a fitted coefficient of 1.00 for each kind of item, a median error of 0.5% per step, and nothing left over per tool round trip. Claude Code's fitted coefficients were 0.97–1.00 per kind, with a median error of 2.9% per step and about 34 tokens left over per tool round trip. With the unrecorded-context item, the median gap per call between reported input and calculated context is 0.1% of the reported input in Claude Code, and 1.2% in OpenCode on Claude models. |

### Gemini models

Google publishes no Gemini tokeniser. Highwater counts Gemini 3 and Gemini 4 models with the Gemma 4 vocabulary, as packed by [cortexkit-tokens](https://crates.io/crates/cortexkit-tokens) 0.2.1 (MIT; the vocabulary is Apache-2.0).

| Topic | Rule |
| --- | --- |
| Matching | A model is matched by its ID whichever provider served it (Google, GitHub Copilot, OpenCode and others), after removing any route prefix ending in `/` and any `@…` suffix. IDs starting `gemini-3` use the rule `gemini-3-gemma4-vocabulary`, and IDs starting `gemini-4` use `gemini-4-gemma4-vocabulary`. Both use the family `gemma4-gemini` and the method `apiSerializationEstimate`. Earlier Gemini models, later ones and aliases such as `gemini-pro-latest` keep the character estimate. |
| Counts | Each item's text is counted on its own, without the token Gemini adds to each request. Images and other files are not counted. |
| Accuracy | On 6 December 2026, compared with Gemini's `countTokens` on 2,202 text samples from local sessions: for the eight Gemini 3 models tried, 97% of samples matched exactly and the mean error was 1.4 tokens; for Gemini 4 Carbon, Hydrogen and Neon, 28% matched exactly and the mean error was 18 tokens (1.8%), mostly in code, shell output and long runs of whitespace. The character estimate's mean error on the same samples was about 210 tokens (19%). |

## Sources

Each source has its own reader, described on its own page:

- [Pi](sources/pi.md): JSON Lines session trees, including replayed system prompts and tool definitions.
- [OpenCode](sources/opencode.md): SQLite databases, legacy and modern layouts.
- [Claude Code](sources/claude-code.md): JSON Lines transcripts and subagents.
- [Codex](sources/codex.md): JSON Lines session files, compressed or not, with guardian reviews, subagents and forks.
- [Copilot app and CLI](sources/copilot.md): JSON Lines event logs.
- [VS Code Copilot Chat](sources/vscode-copilot.md): session files and the trace database.

## Prompt search API

Home combines two searches. [Catalogue search](home-api.md#session-list) checks fields such as the title and first prompt, even when typed prompt search is off. Highwater indexes the text each [source reader](#sources) identifies as typed, including queued prompts and slash commands when recorded and recognised. The reader can omit a final unanswered message or a branch the user rewound.

The index excludes assistant replies, tool results, inherited prompts, recognised parent tasks and messages marked as bb or agent traffic. An unmarked task from another bb thread can look like a typed prompt. In a Claude Code subagent, Highwater treats the first eligible prompt outside inherited history as the parent's task. The catalogue can still show that task, inherited text or a bb message as the [first prompt](#session-catalogue).

[OpenCode search](sources/opencode.md#typed-prompts) skips child sessions and reads user text directly from the selected database layout.

The HTTP API is internal to Highwater and its bb plugin and may change between releases.

`GET /api/sessions/search?q=<text>` searches typed prompt text for sessions in the current catalogue. It requires all whitespace-separated words and matches the final word as a prefix. Matching ignores case and diacritics. The server treats the query as text and builds the SQLite FTS5 expression itself.

```json
{ "indexed": 412, "total": 1880, "truncated": false, "results": [{ "id": "pi-…", "score": -7.2, "snippet": "…word…" }] }
```

- `total` counts catalogue sessions eligible for indexing, excluding OpenCode child sessions and file references shared by different files. Repeated listings of one file count once. File entries must match the current path, size and modification time before they can count as indexed or match a search. OpenCode entries remain specific to their database.
- `indexed` counts eligible sessions with a current index entry, including sessions with no typed text and sessions whose prompt read failed. A failed read can add an empty entry. If a whole OpenCode database read fails, only sessions without an existing entry get an empty one.
- `results` contains at most 200 entries in ascending BM25 score order. Each `id` is a catalogue reference. `snippet` contains plain text with U+E000 and U+E001 around matches and `…` where text was cut.
- `truncated` is true only if more than 200 eligible sessions match. Narrowing the query can reveal matches beyond the cap.

Home uses the [statistics API](home-api.md#session-list) for every search, including when figures are unavailable. The server combines catalogue matches with typed prompt matches when prompt search is enabled. Search narrows the list, not the statistics.

A missing or whitespace-only query, or a query over 64 words or 1,000 characters, returns HTTP 400. The index removes the two highlight marker characters from stored prompt text. When prompt search is disabled or the server cannot create an in-memory fallback, the endpoint returns HTTP 404. It uses the same [local host and origin checks](architecture.md#local-access-and-storage) as the other API routes.

## Analysis API

### Requests and responses

`GET /api/sessions` lists the sessions Highwater found, each with a reference such as `pi-…`, `opencode-…`, `claude-code-…`, `codex-…`, `copilot-…` or `vscode-copilot-…`. `GET /api/sessions/{id}/analysis` returns one session's analysis. The server looks sessions up only by these references: it never accepts a file path or database ID over HTTP, and a reference that matches more than one session is rejected.

The top-level `schemaVersion` is the only version number in the response; the current schema is version 1. Responses have an ETag, and a request with a matching `If-None-Match` gets an empty `304 Not Modified`.

The analysis holds labels, structural metadata, short previews of each item's content, and normalised usage and cost. It does not repeat raw session records or provider payloads.

### Lazy discovery

`highwater serve --lazy-discovery` (or `HIGHWATER_LAZY_DISCOVERY=1`) is for local clients that need individual threads rather than the Home view. It requires `--no-default-sources`, `--no-session-figures` and at least one explicit `--pi-root`, `--claude-root`, `--codex-home` or `--opencode-db`. Other sources are not supported. The server inventories filenames and file stamps before announcing `Highwater capability: lazy-discovery-v1` and the normal listening line. It does not read transcripts or calculate statistics at startup. `GET /api/sessions` and `POST /api/statistics` return `501` rather than partial results. Ordinary servers do not offer the resolver.

`GET /api/sessions/resolve?harness=pi&providerThreadId=example` takes a provider and an ID, not a path. URL-encode the ID. It must contain 1 to 256 UTF-16 code units and no control characters. A successful response is `{"sessionId":"pi-…"}` or `{"sessionId":null}` for a miss. Use the returned reference with the usual analysis and item-content endpoints on the same server. Resolve again on refresh or after a restart. Invalid queries return `400`, ambiguous references `409` and unavailable discovery `503`. If a file changes during a listing read, Highwater retries that file up to twice. Three consecutive changes return `409 SESSION_SOURCE_CHANGED`.

- `pi` matches the bridge filename, replacing each code unit outside `A-Z`, `a-z`, `0-9`, `.`, `_` and `-` with `_` and appending `.jsonl`. The transcript header can have a different ID.
- `claude-code` matches `<id>.jsonl` across projects, excluding subagent directories. Directory separators and `.` or `..` are invalid IDs.
- `codex` requires a complete UUID. It matches the UUID suffix of active and archived `rollout-…-UUID.jsonl` and `.jsonl.zst` files without regard to UUID case. As in ordinary discovery, the newest copy of a Codex reference wins.
- `opencode` matches the exact native session ID in each configured database, not a filename. The server announces `Highwater capability: lazy-opencode-v1` before the lazy discovery announcement. It queries only the requested session, applies the [normal layout selection rules](sources/opencode.md#reading-sessions) and excludes child sessions and sessions without responses. Duplicate matches return `409`. A database that cannot be checked makes the lookup unavailable. The server rechecks the binding before and after each analysis or item-content read. It reads committed snapshots, including WAL changes, without watching the databases or refreshing the file inventory. Resolve again after database replacement.

For file-based providers, only matching files are read. Forks are eligible, subagents and transcripts without responses are not. The newest listed modification time wins, including nanoseconds, then the lowest reference. More than 64 candidates for one ID is treated as ambiguous. The watcher refreshes the inventory and invalidates changed or missing listings without reading transcripts. A new file may not match until the next refresh.

Analysis and item-content requests recheck the issued path and reference before and after reading. If the file grows, Highwater checks the current listing for the same provider and filename. An analysis already in progress can return its original snapshot. A different reference, a move or an ambiguous match cannot silently replace the requested session. Resolve again to follow a move. As with ordinary discovery, listing and analysis caches use file size and modification time, so a rewrite preserving both can go undetected.

If a folder scan fails, the server drops that folder's candidates and retries discovery on the two-second polling cycle. Healthy folders remain usable. If no session matches and any configured folder for that provider could not be scanned, lookup returns `503` instead of a miss.

Unlike full discovery, this mode cannot detect a duplicate reference hidden in an unrequested filename. It rejects collisions among discovered listings and remembers which provider filename identity received each successful reference until the process exits. A different filename identity cannot take over that reference after deletion. A move that preserves the filename identity, including archiving a Codex rollout, can be resolved again.

### Context items

`ContextItem.label` is a short title, also used for accessibility, worded for each source. Pi tool results are labelled from their matching tool call on the selected branch where there is one: **Assistant · write** labels the call, and **Write result · filename** labels its result (likewise Read, Edit, Bash, Grep and Find). Previews are kept separately and are never read back as tool arguments. An image's preview gives the size of its encoded data, usually base64, not of the decoded image.

Each model call lists its context items by position in `contextItems` (`contextItemIndexes`, `addedItemIndexes`, `droppedItemIndexes`), in context order, rather than repeating their IDs; the frontend's `indexAnalysis` turns them back into IDs.

The analysis includes every compaction that has a summary, even when no later call reads that summary, as when another compaction replaces it or the session ends. Such a summary has no presence and is in no call's context. Where the agent records the compaction's own call, that call is still priced and counted in the session's cost.

Band heights and Composition use each item's local token estimate, not provider prompt totals. When a session has no token estimates, the chart says so rather than drawing bands from byte sizes. The older `displayWeight` field still holds each item's serialised size in bytes, for diagnostics only.

### Usage and missing values

- Missing counters stay missing: they are never treated as zero or worked out from reasoning text.
- When [Codex repeats the previous running total](sources/codex.md#reading-sessions), the response still counts as a call. Its usage and price are missing. The repeated counts do not add reasoning to context or imply a context reset.
- Failed or aborted Pi attempts with default-zero counters keep those zeros in `usage.placeholder`, not as measured usage or cost. Their other counters are unavailable, running totals carry the gap forward, and the reported-input line breaks at them.
- Session totals (`reportedPromptTokens`, `reportedCompletionTokens`, `reportedReasoningTokens`, `reportedCostTotal`) add up the calls that recorded a value. `reportedUsageCoverage` and `reportedCostCoverage` count the calls that recorded one, the failed attempts, and the other calls with nothing recorded, and the summary shows this whenever some are missing.
- The call inspector shows **Recorded output** (`usage.recordedOutput`) and, when present, **Recorded reasoning** (`usage.reasoning`) as the source recorded them, and `usage.outputReasoningRelationship` says whether one includes the other. The details are in the usage disclosure rather than a warning. `usage.output` and `reportedCompletionTokens` stay the normalised completion totals, with reasoning counted exactly once when that is known, and costs, running totals and output rates use them.
- Coverage figures tell apart a recorded zero, a partial figure and an unavailable one. A summary written at the very end of a session can be selected but has no exposure.
- When a reader reports reconstruction limitations, the response includes `reconstruction: {status: "partial", explanationCodes: [...]}`. If the reader reports no limitations, the response omits `reconstruction` without claiming the reconstruction is complete.
- Known request framing is an approximation for text-only chat routes.

### Timing

The optional `session.callTimingBasis` is the basis the reader can supply: `pi-message-timestamps`, `copilot-usage-duration`, or `vscode-copilot-trace-spans`. It does not mean a particular call has a recorded start or a usable duration. Use that call's own `timing.basis` and timing values. If the session field is absent, the response does not declare a reader timing basis.

Each `modelCalls[].timing` keeps `startedAtMs` (when Pi created the assistant message) and `recordedAtMs` (when the entry was saved) as UTC epoch milliseconds, or `null`. Each is kept if valid, even for unknown or custom APIs, and a malformed timestamp becomes `null` without rejecting the session.

For Pi's built-in APIs that Highwater has checked, a positive interval between the two gives `durationMs`, with the basis `pi-message-timestamps`. It is the elapsed time the client saw, including waiting, retries and any extension processing, not generation time alone and not the tool calls that followed. A successful response with reported output also gets `effectiveOutputTokensPerSecond = output × 1000 / durationMs`; output already includes reasoning, so it is not added twice. Failed or aborted responses, missing output, missing, reversed or zero intervals, and APIs whose timing has not been checked get no rate. Highwater does not work out gaps between messages, time to first token or streaming timing. The call inspector shows the approximate elapsed time and output rate; the absolute times are kept but not shown yet.

### User turns

The viewer's **Avg calls per user turn** and the table in **Session details** use the report's user-started turns, described below. Calls in automated turns do not contribute to the average. The viewer and `turnsByStarter` classify prompts within each session. A child session may record its parent agent's instructions as a user prompt. To avoid counting delegated work as a separate human request, the report's `costConcentration` counts only direct costs and user turns in sessions without a recognised parent reference, including forks.

The report identifies child sessions by recognised parent references, not by whether an agent delegated work. The **Child sessions** summary (`subagentCost` in JSON) includes each reported descendant with such a reference once. Forks do not count as children.

The optional analysis field `userTurnStats` gives `count`, `average`, `median`, `p90`, `max` and `maxFirstCall` for each of `calls`, `costUsd` and `elapsedMs`. Each row uses the same eligible turns for all its statistics. `maxFirstCall` is the one-based index of the first model call in the earliest turn with the unrounded maximum, not a turn number. An empty sample has a count of zero and null values for the other fields. The median averages the two middle values for even samples. P90 is the value at rank 90% of the sample size rounded up, counting from one in ascending order.

Calls and costs include work recorded so far, even for unfinished turns. Failed attempts count towards model calls but their placeholder amounts do not count towards cost. A turn needs at least one other call and a price for every such call. A priced retry qualifies, but a turn with only failed attempts has unknown cost, not zero. Cost uses the low end of ranges, including subscription API equivalents, not necessarily charges. Elapsed time includes tool work. It requires a completed recorded turn with matching call bounds and a known duration. Trailing Pi `usage` requests, including cache warming, do not affect this match. `estimatedTimes` counts durations estimated from timestamps. Highwater does not add up model response times to fill gaps.

Each recognised analysis turn has a `summary`. `reportedPromptTokens`, `reportedCompletionTokens` and `reportedReasoningTokens` use the session subtotal rules over that turn's calls. `reportedUsageCoverage` counts calls with recorded usage, failed attempts excluded from the subtotal and calls without usage; no coverage gives a null subtotal, not zero. `costSummary` uses the session pricing rules, with separate amounts for calls billed per token and calls covered by a subscription kept separate and unknown and failed-attempt counts retained.

`firstCallInputTokens` and `lastCallInputTokens` are the reported input of the first and last calls, or null when unavailable. Tool counts are not part of `summary`; the viewer counts tool calls and failures from each turn's calls' `toolCallsAfter` entries. Unfinished summaries cover only calls recorded so far. Analysis output version 4 adds these summaries without changing the reader's turn ranges. Older analyses can omit `summary`.

User labels and turn prompts join a short bracketed tag alone on the first non-empty line to the next non-empty line. The tag contains 1–80 characters without nested brackets; other first lines stay unchanged. This rule does not apply to assistant text, commands or paths. When a turn uses typed text, it joins the tag to the next line and keeps the remaining lines up to the prompt limit.

In all six sources, including both OpenCode layouts, bb messages carry `sentBy: harness`. VS Code Copilot Chat classifies the request item from the typed `message.text`, not the rendered message sent to the model. The first non-empty line identifies the `turnStarter` as `bbSystem` for `[bb system]`, `agentMessage` for `[bb message from thread:…]` or `bbWorkflow` for `[BB workflow …]`. The Copilot app and CLI also mark recognised injected inputs with `sentBy: harness` and `turnStarter: injectedContext`. Neither these inputs nor bb messages count as user turns or reset carried-context age. Steering messages from the Copilot app and CLI do not start report turns.

Recorded turns include `promptItemId`, the ID of the user message item that started the turn, or null when none exists. Older analyses can omit this field. The Turn section uses it to open the starting message. In either OpenCode layout, a turn without a linked item still shows its prompt preview as text if available. The preview does not add an item to any call's context.

The report combines recorded turns with the first call to read each new, non-inherited user message, unless that call is inside a recorded turn. Starts at the same call are one turn; the session's first call always starts a turn. Every call belongs to exactly one turn. A turn is a user turn when a user-written message first appears at its start. For a recorded turn in OpenCode or the Copilot app and CLI, the report uses the linked prompt if there is one, even if an earlier call already read it. Inherited messages and messages marked `sentBy: harness` do not qualify. Both OpenCode readers keep turns started by bb messages. When compaction removes the link to the prompt, the report counts the turn as user-started only if it has no recorded `starter`. Other recorded turns without a user message retain their agent starter. The carried-context age counts user turns only.

When the agent identifies user turns, the analysis can include `turns`: ordered, disjoint inclusive ranges of one-based model call indexes (`firstCall`, `lastCall`). Each has an optional prompt preview, whole-turn `durationMs` and outcome `status` (each `null` if unknown). `durationEstimated` is `true` for elapsed time estimated from entry or event timestamps rather than provided as a recorded duration; analyses from Highwater 0.5.6 and earlier leave it out. `combinedCalls` indicates that a call entry represents more than one model call. A call outside these ranges has no identified turn.

Codex matches `task_started` and `task_complete` or `turn_aborted` by turn ID and uses the recorded `duration_ms`. If the field is absent, Highwater estimates duration from those two event timestamps when both are valid and in order. Claude Code uses `turn_duration` only when it can be attached unambiguously to the selected branch and the current prompt. The final assistant record gives `failed` for an API error or `completed` for `end_turn` or `stop_sequence`; other outcomes stay unknown. When the selected branch has no applicable markers, each prompt starts a turn, including a background task's notification. Highwater keeps turns with either recognised outcome and estimates duration from the prompt and final assistant timestamps. Pi estimates from the user entry to the final assistant response. The response's `stop`, `error` and `aborted` reasons give `completed`, `failed` and `interrupted` respectively. The duration is omitted if either timestamp is missing or the difference is invalid. Standalone Pi `usage` requests do not change the recorded outcome, elapsed time or last activity. VS Code Copilot Chat groups calls by saved chat request and subtracts the request timestamp from `modelState.completedAt` for completed or failed requests. Cancelled requests can have a synthesised completion time, so their duration is omitted. These are not per-call timings.

Copilot app and CLI sessions match calls to the most recent eligible main-agent user message with the same `interactionId`. A call without a matching ID is not assigned to a request. Steering and recognised injected inputs are not eligible. A request is omitted if it has no matching calls, or if a non-compaction call that does not belong to it falls between its first and last matching calls. Compaction calls are included only between matching calls of the same request. A terminal text reply with a normal stop and no continuing tool work is completed; an attributable `abort` is interrupted. A failed model attempt alone does not establish the request's outcome. Queued requests are timed from their first call start, not from the message timestamp.

Only the last turn can have status `unfinished`, and only when it has at least one call and no recorded or recognised end. Its `durationMs` is measured from the prompt or request start to the latest timestamped activity the reader uses, with `durationEstimated: true`. It is `null` if either timestamp is missing or the difference is invalid. It does not measure time to the present.

Claude Code keeps this last turn when no duration marker matches, or, without markers, when the final reply has neither a normal stop nor an API error. Multiple matching markers remain ambiguous and are omitted. Codex keeps a pending `task_started` turn at end of file. Pi keeps the last turn as unfinished if its last assistant response has no recognised end. VS Code Copilot Chat uses `unfinished` only for the last request with pending `modelState.value: 0`, measuring to the latest round timestamp if available. Earlier VS Code Copilot Chat requests with unknown status remain `null`. The Copilot app and CLI can show the last attributable request as unfinished. Elapsed time stops at the latest attributable activity, not at hooks, usage checkpoints or shutdown. Earlier Copilot app and CLI requests with unknown status remain `null`.

Legacy OpenCode uses assistant `parentID` to link calls to their initiating prompt. A normal `stop` ends the turn only if the final assistant has no tool calls. A terminal error is failed and an explicit abort is interrupted. Completed, failed and interrupted durations are estimated from the prompt to the last assistant's recorded completion time. The last open turn uses the latest timestamped activity that can be attributed to it. Earlier turns without a recognised end, and calls whose parent links do not give a single contiguous range, are left out. When OpenCode compacts automatically, the summary call and calls linked to the immediately following synthetic continuation can stay in the same turn. The summary does not supply the turn's outcome. Manual compaction calls and trailing summaries are outside the turn range. If OpenCode copies the original prompt into a new message after an overflow, Highwater treats the copy as a separate prompt.

Modern OpenCode has no assistant parent links. Highwater estimates turns in stored `seq` order, not timestamp order. A user message with text, attachments or agent mentions starts a range, including when bb sent it. Highwater identifies bb messages from the message text, not the text of attached skills. Injected records do not start a range. A recognised `idle` outcome closes the current range. A range without an assistant call is discarded, and any later calls before the next prompt are outside a turn. Without a recognised `idle` outcome, the final assistant supplies the outcome under the same rules as in the legacy layout. A later prompt does not establish an outcome for the earlier one. OpenCode itself can group prompts steered into a running execution together; Highwater still starts a new range at each prompt. Elapsed time uses the `idle` timestamp, the final assistant's completion time, or the latest attributable activity for the last unfinished turn. Missing or invalid times leave the duration unset. Manual compaction does not change the outcome and its calls are outside the range. An automatic compaction aggregate inside a range sets `combinedCalls`; trailing aggregates are outside the range. Automatic compaction after the final assistant clears the outcome. Unless a recognised `idle` follows before the next prompt, an earlier turn is omitted and the last turn is unfinished.

### Limits and caching

Integers in the analysis are limited to `Number.MAX_SAFE_INTEGER`, and invalid required values or counts are rejected before a response is sent. A total that would exceed that limit is `null`, never a partial figure.

Three more version numbers identify cached results inside the server and are not part of the response: the output version (24), the tokenisation profile version (profile IDs start `profile-v1-`) and the payload fingerprint version (1). Each source identifies a session's content differently:

- **Pi and Claude Code** files by their size and modification time. A rewrite that keeps both can go unnoticed, and file system races are not completely ruled out. Claude Code transcripts add the file kind (main session or subagent). A file being appended to is analysed as it was when the read started, and a response read while the file changed has an ETag that is never repeated (see [Reading a file that is being written](architecture.md#reading-a-file-that-is-being-written)).
- **OpenCode** sessions by their database, native session ID and a digest of their content, read in one committed transaction.
- **VS Code Copilot Chat** sessions by the session file's size and modification time, plus a fingerprint of the trace database.

When the server shuts down, it waits a limited time for work in progress, and a scan still running then cannot publish its results.

## Cost assessment

Analysis output version 7 removes `session.harnessSessionCost`. The session cost uses only assessed model calls. `reportedCostTotal` still sums recorded per-call costs.

Analysis output version 8 changes `turns`: new turns for Copilot app and CLI and legacy OpenCode sessions, and new statuses and durations for Pi, Claude Code and Codex. Calls and costs are unchanged; user items from Copilot app and CLI and VS Code Copilot Chat gain `sentBy`, `turnStarter` and, for the Copilot app and CLI, `delivery`.

Analysis output version 9 uses the typed prompt records for `turns[].prompt` in sessions from Copilot app and CLI and VS Code Copilot Chat, up to 640 characters including any ellipsis. The optional `turns[].promptIsTyped` is true for these prompts. Otherwise the viewer still uses the stored-message preview. Item labels, calls, context and costs are unchanged.

Analysis output version 10 adds `turns` for modern OpenCode sessions. Calls, context and session totals are unchanged.

Analysis output version 11 sorts OpenCode's `contextItems` by first call and then by ID, like other readers, and updates the item indexes in model calls. Turn ranges, costs and catalogue figures are unchanged.

Analysis output version 12 adds `session.recordsCostComponents` and, where supported, `session.callTimingBasis`. Schema version 1, existing analysis fields and the session catalogue are unchanged.

Analysis output version 13 adds `userTurnStats` to the analysis. The public schema remains at version 1.

Analysis output version 14 fills in the existing session cache-read totals, coverage and share for [OpenCode](sources/opencode.md) from recorded input counters. Per-call economics and the public schema are unchanged.

Analysis output version 15 includes two additional [Pi Completions routes](sources/pi.md#cache-read-share) in the session cache-read totals, coverage and share. The public schema is unchanged.

Analysis output version 16 requires explicit cache reads for Codex and both Copilot sources in the session summary. Copilot calls no longer need a recognised API for this summary. The public schema remains v1.

Analysis output version 17 keeps the boundaries of Codex calls with confirmed repeated usage. These calls no longer inherit the previous call's usage or price. The public schema is unchanged.

Analysis output version 18 adds `max` and `maxFirstCall` to each `userTurnStats` row. The public schema remains at version 1.

Analysis output version 19 adds `economics.cacheReadMeasured` to each call. The flag is true when explicit reads and a consistent prompt support the per-call share. With zero input tokens, the share is undefined even when all token counts are recorded as zero. The inspector and the River check both calls before showing a change. In older exports without the flag, both accept validated positive shares from any reader, but accept a zero share only from Pi and Claude Code. Codex and both Copilot readers can default missing reads to zero. For these ambiguous zeros, the inspector shows **Unknown** and the River omits the input split. The public schema remains at version 1.

Analysis output version 22 counts standalone Pi `usage` entries as model calls. The public schema remains at version 1.

Analysis output version 23 excludes repeated Codex usage, marks failed Codex tool calls and excludes bb messages from OpenCode user turns. The public schema remains at version 1.

Analysis output version 24 removes `additionShare`, `removalShare` and `churn` from each call's `tokenAnalysis`. Its `age` still counts items at least 5, 10 and 20 calls old but no longer totals their tokens. The session's `reconciliationComparableCalls`, `reconciliationCompleteCalls`, `calculatedTokenTurns` and `calculatedTokenTurnsCoverage` are no longer duplicated under `tokenAnalysis`. The analysis also omits `tokenAnalysis.callsMissingProviderUsage` and `session.missingProviderUsageCalls`. Reported usage coverage is unchanged. The schema remains at version 1.

Each model call has a `costAssessment`. The session's `costSummary` separates per-token costs from API-equivalent costs. See [why Highwater assesses costs](../data/prices/README.md#why-costs-are-assessed).

| Billing | Situation | Kind | Amount |
| --- | --- | --- | --- |
| Per token | The agent recorded a cost above $0 | `recorded` | The recorded cost |
| Per token | The recorded cost is $0 or missing, and the provider listed the model at $0 then | `free` | $0 |
| Per token | The recorded cost is $0 or missing, and the provider listed a price then | `estimated` | Token counts × the provider's rate on that date |
| Subscription or the Claude Code and Codex cases below | Any | `apiEquivalent` | Token counts × the lab's API rate on that date |
| Any | Missing provider, model or call time, missing rates or token counts needed for an estimate, or a failed attempt with [placeholder counters](#usage-and-missing-values) | `unknown` | None |

- **Billing mode** comes from `data/prices/billing-modes.toml`. Pi's `openai-codex` provider is a ChatGPT-plan subscription. GitHub Copilot was a subscription (charged per request) before 1 June 2026, and per token from then. OpenCode records a ChatGPT-plan login under the plain `openai` provider, so an OpenCode `openai` call recorded at $0, at a time when models.dev lists a price for that model, is treated as a subscription, and the call details say so. Claude Code's `anthropic` calls and Codex's `openai` calls don't distinguish subscriptions from API keys. Highwater prices these calls at Anthropic's or OpenAI's API rate (`apiEquivalent`). The call inspector says **API rate**. See [session details](viewer-reference.md#session-details) for subtotals and the agent's recorded total.
- **Prices** come from `data/prices/prices.json`, generated from models.dev's git history plus amendments, including corrections converted from wakamex/model-prices; see [data/prices/README.md](../data/prices/README.md). Each rate records when it started and how that date is known: documented, first seen on a pricing page, or the date of a models.dev commit, which can be days after the provider's change. A call before a model's first listed price uses that first price. Highwater never downloads prices.
- **The calculation** is uncached input, cache reads, cache writes and output, each times its rate, using whichever long-prompt tier applies. A missing cache-read or short cache-write rate falls back to the input rate. When usage identifies one-hour cache writes, both the report and the cost assessment use Anthropic's twice-input-rate rule, even if the short write rate is missing. The report exposes base rates, while whole-call costs use the applicable tier. Output must include reasoning exactly once. When that can't be established for a call (see [OpenCode usage](sources/opencode.md#usage-and-cost)), the amount is a range from output alone to output plus reasoning, shown when the ends differ by at least 1%.
- **Pi's own figure** for subscription calls is kept in `recordedByHarness` but not used as the amount, so Pi and OpenCode calls are priced the same way. Pi recorded its figure at the time of the call with its own rates, which can differ: for example, for GPT-5.6 Sol calls after OpenAI's price cut on 21 August 2026.
- `reportedCostTotal` and `reportedCostCoverage` summarise the costs the agent recorded. The optional `session.recordsCostComponents` says whether the reader supplies a breakdown of recorded cost, regardless of whether any particular call has one. It is `true` for Pi and Copilot app and CLI, and `false` for OpenCode, Claude Code, Codex and VS Code Copilot Chat. OpenCode and VS Code Copilot Chat can still supply a recorded total. This field does not select a cache or cost policy. Older analyses omit it.

## Cache and cost policies

A cache policy says how a provider's usage counters add up to the prompt, so the Cache & cost track can show cache reads, writes and fresh input. Model names alone never select a policy.

- **Claude Code** calls use `anthropic-messages-cache-v1`: prompt tokens are uncached input + cache reads + cache writes. Pi's rules for recorded cost components don't apply, because Claude Code records no cost.
- **GitHub Copilot's `openai-responses` route** adds the uncached input, cache read and cache write counters to get prompt tokens. If any counter is missing, the usage is incomplete. A call with a recorded prompt of zero has no ratios. Pi's cost components, worked out from its configured rates, are shown when all of them are recorded.
- **Direct OpenAI** policies only need the uncached input and cache read counters to calculate prompt tokens. They mark cache writes as unreported for Completions or as not retained by Pi for Responses. A positive cache write count makes the call unsupported by these policies.

The session cache-read share divides total reads by total input on the same qualifying calls. It is not an average of call percentages. **Partial** means a known share excludes some calls, not counting failed placeholders. Missing usage still counts against coverage. No qualifying calls, zero total input or sums outside the safe integer range give **Unknown**.

[Codex](sources/codex.md), [Copilot app and CLI](sources/copilot.md) and [VS Code Copilot Chat](sources/vscode-copilot.md) record input including cached tokens. The summary requires explicit reads and input, even when the per-call figures default missing counters to zero. It rejects invalid counters, reads plus writes above input and inconsistent totals. Writes may be absent. Positive writes count within Copilot input but disqualify Codex calls. Copilot calls can qualify without a recognised API. VS Code requires a matched trace.

[Pi's session cache-read share](sources/pi.md#cache-read-share) can include OpenRouter and GitHub Copilot Completions calls even though their per-call economics remain unsupported. This does not change chart ratios, discontinuities or pricing.

Pi's cost-component rules were checked against Pi 0.78.0's provider adapters and may not hold for other versions.

## Home statistics

[Home](user-guide.md#dates-and-chart) counts each matching model call once in its own session, including calls from child sessions, retries, automated work and recorded compactions. If a [source reader](#sources) reports several calls as one entry, it counts once. Expanding a parent row does not change the totals. **No project** follows the same rules as any named project.

Dates use the time zone of the machine running Highwater. The whole call counts on the date of [`recordedAtMs`](#timing), falling back to `startedAtMs`. Each prompt counts on the date the source recorded it. If neither call time is usable, the call is **Undated**. A prompt without a usable time is also **Undated**. Neither takes its date from the other or from the last file change.

A session is **active** if it has a matching call. A prompt alone can affect Cost per prompt without making the session active. A session active on several days or in several groups counts only once overall.

### Cost, tokens and cache reads

- **Cost (USD)** combines [costs recorded by the agent, estimates and API equivalents](#cost-assessment). It is not a bill. Known free calls contribute zero. Highwater adds the unrounded lower and upper amounts separately. An exact price contributes the same amount to both totals. The chart, ranking and Cost per prompt use the lower total. **Coverage & dates** shows the total or range, how many calls were priced and why other calls could not be priced.
- **Tokens** is the sum of full reported input and [normalised output](#usage-and-missing-values) for calls with both values. Input includes cache reads and writes. Output counts reasoning once when known. If either value is missing, neither contributes. The separate input and output totals in a session or [report](report.md#json) can cover different calls, so adding them can give a different result. Home does not use local context estimates.
- **Cache-read share** uses the [session summary rules](#cache-and-cost-policies), not the River's per-call display. It divides total explicit cache reads by total input on the same qualifying calls. With positive input, zero recorded reads give 0%. Missing reads do not count as zero. If calls match but none qualify or their total input is zero, the share is **Unknown**.

The details for each figure, interval and group count qualifying calls and exclusions by reason. Failed attempts with [placeholder counters](#usage-and-missing-values) count as calls but contribute to none of the four figures. A failed call with measured usage can still contribute.

Home keeps known subtotals, even zero, when other calls lack measurements. **Unknown** means there is no usable value, for example when no matching call has a price or a token sum exceeds the safe integer range. **No activity** means no calls matched, not that calls were free. Home reports missing session data separately.

### Cost per prompt

Home divides the known cost of matching calls by the number of eligible prompts in the selection. Prompts count even if their session has no matching calls or none of its calls have a price. With at least one prompt, a measured cost of zero gives $0 per prompt. With no prompts or no measured cost there is no ratio. When combining days or groups, Highwater adds costs and counts prompts before dividing, including contributions from days or groups with no ratio of their own.

Only sessions without a recognised parent contribute prompts. A fork contributes its own prompts, not inherited history. Parent tasks and recognised automation do not count.

Each message or command the reader identifies as typed counts once, including queued and steering messages. Two submissions count twice even if the text and time match. Highwater does not count individual lines, text parts, [turns](#user-turns) or [search hits](#prompt-search-api). The count depends on what the reader can recover: an unanswered message may be absent and unmarked automation may look like user input.

For [OpenCode](sources/opencode.md), Home reads prompts and calls in the same SQLite transaction. It combines each legacy user message's text parts, excluding synthetic and ignored parts. For modern messages it reads the inline text. In both layouts it skips blank text and recognised bb messages, and dates each prompt by the message's `time.created`, not the database row's creation time.

- **Project or Agent:** each group uses its own prompt count. For **Other**, Home adds the included groups' costs and divides by the sum of their prompt counts.
- **Model or Provider:** Home divides each group's cost by the same prompt count for the selected dates, projects and agents. The result is a contribution to the overall cost per prompt, not an average for prompts sent to that model or provider. Filtering by model or provider changes the cost, not the prompt count. For **Other**, Home divides the combined cost by the shared count once.

### Worked example

A session without a parent records one prompt on Monday and none on Tuesday. In the server's local time, the call to model A at 23:58 on Monday records 100 input tokens and 0 output tokens. The call to model B at 00:02 on Tuesday records 300 input tokens and 5 output tokens.

| Selection | Cost | Tokens | Cost per prompt | Cache-read share |
| --- | ---: | ---: | ---: | ---: |
| Monday (A) | $0.20 | 100 | $0.20 / 1 = $0.20 | 80 / 100 = 80% |
| Tuesday (B) | $0.40 | 305 | No prompts | 20 / 300 ≈ 6.7% |
| Both days | $0.60 | 405 | $0.60 / 1 = $0.60 | 100 / 400 = 25% |

Across both days there is one active session. Grouped by **Model**, A contributes $0.20 per prompt and B contributes $0.40. Filtering to B alone gives $0.40 per prompt across both days. Neither day has a ratio on its own: Monday has the prompt but no matching call, and Tuesday has the call but no prompt.

## Session catalogue

The catalogue covers whole sessions. On [Home](user-guide.md#home), the statistics list instead reports the calls that match the selected dates, interval and filters. Opening a row always analyses the whole session.

The session list includes `promptRevision`, a decimal string scoped to the server generation. It changes when the [prompt index](#prompt-search-api) advances or the set of sessions to search may have changed.

The session catalogue includes optional `firstPrompt`, normalised to one line and limited to 300 characters plus an ellipsis when truncated. For every agent, `total` is `{kind: "estimate", summary}`, where `summary` has the `costSummary` subtotals and coverage counts without `priceData`. An omitted `total` means the session has not been checked. `null` means no summary could be obtained. A summary can also have no priced calls. Home does not add these whole-session totals. A collapsed parent shows the cost of matching calls in the parent and its descendants for the selected dates, interval and filters. Expand the parent to see its own cost separately.

The catalogue prefers an eligible prompt when choosing `firstPrompt`. For a Claude Code or Codex subagent it shows the parent’s task when its text is visible. A fork in Claude Code, Codex or Pi shows the first inherited prompt, shortened to at most 100 characters including any ellipsis, followed by ` → ` and the fork’s own first prompt. It shows the shortened inherited prompt alone when discovery finds no prompt of the fork’s own. When discovery finds no typed prompt, visible parent task or inherited prompt, it uses the first line of the first bb message.

For OpenCode, an absent `firstPrompt` can mean the server has yet to read it or the read found no first prompt. A prompt that is edited or reverted in OpenCode keeps its previous text in the catalogue until Highwater restarts, while the session remains listed in the same database file.

Catalogue entries have optional `gitBranch`, the last recorded Git branch other than `HEAD`. When a session recorded several distinct branches, `gitBranches` lists them in first-use order. Missing branches are omitted; Highwater never reads the folder's current checkout. These fields are read during discovery and cached by file stamp, independently of costs and calls. They describe Git branches, not the conversation branches used for replay.

Catalogue entries also have optional `calls`: `{count, peakInput, models}`, worked out in the same background pass as costs. As for `total`, a missing field means the session has not been read yet and `null` means no figures are available, for example because the session cannot be loaded.

Each catalogue row can include `lastActivityAt`, a UTC timestamp from recorded conversation activity. Claude Code provides it during discovery. For other sources it becomes available as the figures worker reads conversations with timestamped messages, requests or call and turn events. The field is omitted when the reader has no activity timestamp. **Duration** is the elapsed time from `startedAt` to `lastActivityAt`, and is unknown when either time is missing after the read or activity predates the start. Home shows **Pending** for a missing duration only while the session's figures are pending. Without figures, a missing duration appears as **Unknown**. `modifiedAt` still supplies **Last changed**, with the same source-specific meaning as before; it is not a fallback for duration.

The session list's `figures` object has `enabled`, `checked` and `total`. `total` is the number of catalogue rows, including child sessions. When enabled, `checked` counts sessions checked for the current source revision, even if no figures were found, sessions still showing figures from a previous read, and sessions with no readable source stamp. When disabled, `checked` is zero. Home uses the separate [statistics API](home-api.md) for progress and figures.

While a session file is still being written, the catalogue can show figures from its latest complete read. Highwater updates them once the file has not changed for 2 seconds and does not cache figures from reads during which the file changed. [Home statistics](home-api.md) keep them in the same way.

The figures cache reuses earlier results for file sessions, including results with unavailable figures. A row must match the canonical session path, reader, size and nanosecond modification time. The file fingerprint also covers the VS Code Copilot Chat trace database and its write-ahead log, or Copilot app and CLI’s `workspace.yaml`, where applicable. Its cache version must also match the figures output version, the analysis output version, the running Highwater package version and the hash of its bundled price data. A changed identity or figures version makes Highwater compute the figures again. OpenCode figures are computed on each start.

`highwater serve --no-session-figures` skips that background pass and disables Home statistics and typed prompt search. The catalogue omits both `total` and `calls`, and per-session analysis remains available. You can also set `HIGHWATER_NO_SESSION_FIGURES` to `1`, `true` or any other non-empty value except `0`, `false`, `f`, `no`, `n` and `off` (case-insensitive). An unset, empty or false value leaves the background pass enabled unless you pass the flag.

- `count` is the number of model calls in the loaded session, the same calls as the analysis's `modelCalls` and the summary's **Model calls**. For Pi and Claude Code these are the calls on the active branch, so calls on abandoned branches are not counted. Pi's recorded `usage` requests count as calls, including cache warming (`stopReason: "cache-warm"`), but not as user prompts. Calls the agent made but did not record, such as Claude Code's title and compaction calls, are not counted. Failed attempts that the analysis keeps as calls are counted.
- `peakInput` is the largest `reportedPromptTokens` of any call: recorded uncached input plus cache reads plus cache writes, or the recorded total input where the agent records only that. Calls whose input is not completely recorded are left out, and it is `null` when no call recorded its whole input. It is not `peakCalculatedVisibleTokens` (the summary's **Peak context**), which is Highwater's estimate of the items it can see in each call's context and needs a full analysis.
- `models` lists each call's `model` with its number of calls, most calls first. Claude Code's `<synthetic>` model, which marks an API error, and calls with no model are counted in `count` but not listed.

The viewer adds descendants' figures to a parent's row when child sessions are hidden: the counts are added, `peakInput` is the largest, and the models' calls are added. OpenCode's figures apply replay's call and usage rules to the session's records.
