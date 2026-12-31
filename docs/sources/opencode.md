# OpenCode sessions

How Highwater reads [OpenCode](https://github.com/anomalyco/opencode) sessions. For the rules that apply to every source, such as tokenisation and cost, see [data semantics](../data-semantics.md).

## Where sessions are

OpenCode keeps sessions in SQLite databases, `opencode.db` and `opencode-stable.db`, under `$XDG_DATA_HOME/opencode` (default `~/.local/share/opencode`), each with `-wal` and `-shm` files. Without source options, Highwater reads those that exist. `--opencode-db` (repeatable) replaces the default list. If a database given with `--opencode-db` is missing, Highwater does not start.

Databases are opened read-only, never migrated or opened with a writable fallback. No credentials or account tables are queried, and referenced files and URLs are never fetched. An OpenCode session with no assistant message has nothing to chart and is not listed, though it is still validated. References are `opencode-…`, a hash of the native session ID, and contain no database path. The same native ID in two databases is ambiguous, and a request for it is rejected rather than choosing one copy.

OpenCode records no Git branch. Its project table records `worktree` and `vcs`, but not a branch, so the session table leaves the branch blank. Highwater does not read the folder's current checkout.

## Typed prompts

The catalogue reads the first prompt separately from the [prompt search index](../data-semantics.md#prompt-search-api). The index skips child sessions. For legacy sessions it joins each user message's text parts, excluding synthetic and ignored parts. For modern sessions it reads only the inline text of `user` records, excluding injected skill text, working directory changes and shell execution records. Both layouts skip blank text and recognised bb messages. The loaded session itself does not expose a list of typed prompts.

## Format

- **Legacy layout:** `session`, `message` and `part` tables. Message and part `data` columns are JSON; IDs and parent and session relationships are columns. Messages are ordered by creation time and ID, and parts by ID. Part types include `text`, `reasoning`, `tool` (one mutable state object holding both the call and its result), `file`, `compaction`, `step-start`, `step-finish` and `patch`.
- **Modern layout:** `session_v2` and `session_message`, ordered by their native `seq`.
- Databases differ in columns between versions, so Highwater reads only the columns it needs and checks which exist, rather than depending on a migration number.

## Reading sessions

Modern `synthetic` and `skill` messages remain user-message items with `sentBy: harness` and `turnStarter: injectedContext`. In legacy records, synthetic-only text and generated compaction requests are marked `sentBy: harness` and do not start turns. User-written text and attachments can start a turn when assistant records link back to them.

- **Layouts.** Highwater reads the legacy `session`, `message` and `part` tables and the modern `session_v2` and `session_message` tables, including databases with only the modern ones. Modern records are read in their own `seq` order. When a database has both layouts, each session is read from one of them, never a mix of the two. The experimental context and input tables are not supported.
- **Duplicate sessions.** When both layouts hold the same session, a legacy row that is strictly newer wins; otherwise the modern one does. If the modern session has no messages, the legacy one is used only when their timestamps are equal and it has messages. A newer, empty modern session never brings back older legacy content. This is a rule based on recency, not proof of which version OpenCode last wrote.
- **Legacy sessions.** A tool part holds both the call and its result. When OpenCode prunes an old tool result, calls before and after the pruning see different versions of it. A compaction starts with a `compaction` part on a user message. The part's `auto` flag indicates whether the compaction was automatic or manual. Highwater links the compaction to the model call that wrote the summary. OpenCode doesn't record the compaction prompt, so the call includes **Unrecorded compaction prompt** alongside the history. The compaction keeps only the summary (rule `summaryOnly`).
- **Child sessions.** A child session's `parent_id` identifies its parent. The task tool that started it records the child's ID in `state.metadata.sessionId`, so the tool's result links to the child session (the item's `childSession` metadata).
- **Modern sessions.** Reasoning and tool calls inside messages, assistant records that carry only usage, recorded system prompt updates and injected context are all read. A completed compaction replaces the history with the recorded summary and the recent exchange OpenCode saved with it (rule `recentExchange`). Its trigger is the compaction's `reason` (`auto` or `manual`). When OpenCode records tokens or cost, Highwater adds one `compaction-aggregate` call. Its totals can cover several requests, including retries, so Highwater shows **Unrecorded compaction inputs and prompt** instead of attributing usage to individual items. Without either figure, Highwater shows the completed compaction without adding a call. A failed or still-running compaction leaves the history as it was. A compaction at the very end of a session, or one replaced by a later one, is shown but appears in no call's context.
- **Rejected sessions.** Sessions with reverts, OpenCode's encrypted checkpoints, unknown record types, or legacy histories with tails, synthetic messages or multiple steps that have not been checked against OpenCode's source are rejected rather than guessed at.

## Viewer turns in legacy sessions

Each assistant record links to its parent user message. Highwater shows a turn when those links establish a single contiguous call range and the final assistant record shows a normal stop without tool calls, an error or an explicit abort. The last turn can also appear as **In progress or no end recorded**. Duration is estimated from the original prompt, using the assistant's completion time for a recognised end or the last attributable activity for an unfinished turn. Missing or invalid times do not produce a duration.

An automatic summary can be part of a turn, including at its start. When a synthetic continuation immediately follows the summary, calls linked to that continuation belong to the same request. A prompt copied after an overflow is treated as a separate prompt. The summary itself does not end the turn. Manual compactions, trailing summaries and calls that cannot be assigned unambiguously stay outside viewer turns.

## Viewer turns in modern sessions

Modern assistant records do not link to a parent prompt. Highwater uses `seq` to group calls after a user message with text, attachments or agent mentions, rather than sorting by time. Injected context, shell results and working directory changes do not start turns. An `idle` record with a recognised outcome closes the current range. A range without an assistant call is discarded, and calls after the marker and before the next prompt are outside any turn. The marker records an execution outcome, not a model finish; OpenCode can include several steered prompts in one execution, but Highwater starts a separate range for each user prompt.

Without a recognised `idle` outcome, a final normal stop without tools, an error or an explicit abort can end the range. Earlier ranges without an end are omitted. The last range can show **In progress or no end recorded**. Highwater estimates duration from the prompt to the idle marker or the assistant's completion time. For an unfinished range it uses the latest attributable activity. Manual compaction stays outside the turn and leaves its outcome unchanged. An automatic compaction aggregate inside a turn counts as combined calls; trailing aggregates stay outside the turn. Automatic compaction after the final assistant clears the outcome. Unless a recognised `idle` record follows before the next prompt, an earlier turn is omitted and the last turn shows **In progress or no end recorded**.

Automatic compaction can run before the first ordinary call after a new prompt. The checkpoint can contain the prompt text without retaining the original message as a context item. In both layouts, if no call includes the original prompt item, the Turn section shows the short prompt preview as text, not as a link. The report still counts the recorded turn as user-started.

## Coverage

Every OpenCode analysis is marked partial, and the **Estimates** note above Session details lists its limitations. Recorded system prompt updates in modern sessions are kept, but they may not show the whole prompt from the start of the session. The system prompt and tools are measured instead as an **Unrecorded request context** item, as described under [Claude models](../data-semantics.md#claude-models), for every model. Images stored as base64 `data:` URLs in tool-result attachments and user file parts are counted as images; other attachments are reported as unsupported content. A note is added when a session was read from one of two layouts, when request boundaries come from migrated data, when a compaction has no recorded usage, and when a compaction's cost covers several requests.

## Usage and cost

OpenCode records optional token counters and a total cost for each call, and Highwater keeps each as recorded.

Whether a step's output includes its reasoning is decided from the step's stored `total`, which OpenCode takes from the provider and which counts reasoning once. Up to v1.3.x, output included reasoning (total = input + output + cache); from v1.4.0, reasoning is stored separately (total = input + output + reasoning + cache). Modern records have no `total`, so a modern record uses the legacy step-finish copy with the same message ID, when the part is under 64 KiB and all its counters match. The database layout and the session's creation version are never used to decide this. When a step's total fits neither rule, or it has none, its output stays unavailable.

The recorded cost is kept as it is; the [cost assessment](../data-semantics.md#cost-assessment) calculates costs separately, including what subscription calls would have cost. The call inspector shows the recorded total without cost components. OpenCode does not provide the API needed for per-call cache policies. Highwater does not show a cache chart, cache changes or per-call durations for OpenCode.

In both layouts, **Cache-read share** in Session details uses the recorded input counters. Highwater divides total `tokens.cache.read` by total `tokens.input` + `tokens.cache.read` + `tokens.cache.write` over the same measured calls. Calls with missing input counters and failed-attempt placeholders do not count. Output, reasoning and prices are not required. The info popover shows how many calls qualify. Zero reads over positive input gives 0%. The share is unknown if no calls qualify, total input is zero or the sums exceed the safe integer range.

## Freshness and limits

Each analysis reads a committed snapshot of the database, and checks a digest of the session's content before reusing a cached result or answering `304`. In [lazy discovery](../data-semantics.md#lazy-discovery), used by bb, Highwater checks just the requested ID on demand, including new sessions and committed changes. A modern fork is looked up by its own ID. Highwater does not follow `fork_session_id` to reconstruct history from the original session.

In normal catalogue mode, Highwater watches the database and its `-wal` and `-shm` files and polls every two seconds to refresh the catalogue and detect database replacements. If one database fails to read, the others keep updating, and the failed one keeps the last catalogue it read successfully.

Reads from SQLite are limited to 32 MiB per value or row, 256 MiB of loaded strings in total, 200,000 rows (legacy messages and parts, or modern messages) and 50,000 sessions, with a 250 ms busy timeout. These limit what is read from the database, not the server's total memory: a stress test with a large database and oversized responses used about 848 MiB, so very large sessions need plenty of memory. A conditional request still reads and hashes the current snapshot, which took about 445 ms for a synthetic 128 MiB database. Responses larger than the 16 MiB response cache are rebuilt even for conditional requests. A response reflects the snapshot its request read; later writes appear on the next refresh.

## Not supported

- Compactions that keep a recorded tail (`tail_start_id`), reverts and forks that require reconstructing the source history, multi-step or retried calls in legacy histories, and synthetic shell or subtask assistants. Highwater rejects sessions with these histories.
- Populated alternate modern storage, and cache or output policies that would need to know which OpenCode version and provider API wrote each message.
- The system instructions, tool schemas, environment, skills and plugin transforms that OpenCode assembles at request time. Stored chat is not the exact request, and current project files or settings cannot reconstruct it.

## Upstream source used as evidence

The rules above were checked against OpenCode's source at these versions:

- [v1.4.0 `message-v2.ts`](https://github.com/anomalyco/opencode/blob/v1.4.0/packages/opencode/src/session/message-v2.ts): row hydration, message and part order, `filterCompacted` and `toModelMessages`.
- [v1.4.0 `compaction.ts`](https://github.com/anomalyco/opencode/blob/v1.4.0/packages/opencode/src/session/compaction.ts): summary linkage, the summary model call, automatic continuation and tool-result pruning.
- [v1.4.0 `index.ts`](https://github.com/anomalyco/opencode/blob/v1.4.0/packages/opencode/src/session/index.ts) and [v1.2.24 `index.ts`](https://github.com/anomalyco/opencode/blob/v1.2.24/packages/opencode/src/session/index.ts): `getUsage` normalisation and cost.
- [v1.4.0 `processor.ts`](https://github.com/anomalyco/opencode/blob/v1.4.0/packages/opencode/src/session/processor.ts): step usage against assistant totals. The processor records usage and cost on both the assistant message and the step-finish part, so summing both would count them twice.
- [v1.4.0 `prompt.ts`](https://github.com/anomalyco/opencode/blob/v1.4.0/packages/opencode/src/session/prompt.ts): context filtering, system instructions assembled at request time, and plugin transforms.
- [v2.0.20 `message-updater.ts`](https://github.com/anomalyco/opencode/blob/v2.0.20/packages/core/src/session/message-updater.ts#L142-L147) and [session message schema](https://github.com/anomalyco/opencode/blob/v2.0.20/packages/schema/src/session-message.ts#L283-L293): idle markers record execution success, failure or interruption other than shutdown.

Pruning sets `state.time.compacted` on a tool part without deleting its stored output; `toModelMessages` then sends `[Old tool result content cleared]` in its place. Calls before and after pruning therefore see different versions of the same tool result.

`python3 scripts/benchmark-opencode.py --full` and `node scripts/accept-opencode-readonly.mjs` check performance and real databases; see [development](../development.md).

The server lists sessions first, then reads the first user message’s text parts (legacy) or inline text (modern) in a background read transaction for each database. A session's prompt is absent until it is read, and stays absent if the read finds no first prompt. The server keeps the result while the session remains listed in the same database file. If you edit or revert a first prompt in OpenCode, the catalogue keeps the previous text until Highwater restarts. The `report`, `session show` and `session list` commands read first prompts in their listing transaction. Both paths reuse the same queries and shorten modern inline text directly from the SQLite result.

On Home, **Cost (USD)**, **Model**, **Calls** and **Peak input** use the same usage rules as the session analysis but cover only calls that match the selected dates and filters. The background worker reads all of the session's records in the selected layout in one read transaction, including legacy tool output. For modern prompts of 64 KiB or more, it checks the text without decoding it when possible. It applies the same call and usage rules as replay without assembling the session's context. It prices calls with the same rules as the header. If the reader rejects a session, its figures are unavailable.
