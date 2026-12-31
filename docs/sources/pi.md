# Pi sessions

How Highwater reads sessions written by the Pi coding agent (`@earendil-works/pi-coding-agent`). For the rules that apply to every source, such as tokenisation and cost, see [data semantics](../data-semantics.md).

## Where sessions are

Pi writes one JSON Lines file per session under `~/.pi/agent/sessions`. Without `--pi-root`, Highwater reads each of these folders that exists:

- `$PI_CODING_AGENT_SESSION_DIR`.
- `sessionDir` in Pi's `settings.json`, in Pi's agent folder (`$PI_CODING_AGENT_DIR`, default `~/.pi/agent`). A path starting with `~/` is in the home folder; other relative paths are not used, because Pi reads them from the working directory.
- `sessions` in Pi's agent folder.
- Sessions bb runs through Pi: `$BB_PI_BRIDGE_SESSION_DIR`, otherwise `~/.bb/plugins/provider-pi/bridge-data/sessions`, and the older `~/.bb/pi-bridge-sessions`.

`--pi-root` (repeatable) replaces these folders. A file found through two folders, such as a folder and a folder inside it, is listed once. Other sources still use their defaults. To read only the locations you specify, add `--no-default-sources`.

The catalogue reads the `session` header for the session ID, working directory (`cwd`) and start time. The public reference is `pi-` followed by 12 hexadecimal characters of a BLAKE3 hash of the session ID. A file without a valid header is still listed, under a reference derived from its first line.

Pi records no Git branch in its session files, so the session table leaves the branch blank. Highwater does not read the folder's current checkout.

## Typed prompts

Highwater records ordinary user messages on the selected branch in file order, excluding inherited entries, bb messages, extension messages and summaries. A leading expanded `<skill>` block becomes `/skill:name` followed by any user text. Catalogue discovery applies the same prompt rules to the first MiB of the file in file order, so it can see records from an abandoned branch or miss a later prompt.

## Format

Each line is one entry with a `type`. Entries other than the header have an `id` and a `parentId`, so the file is a tree: rewinding and retrying in Pi starts a new branch from an earlier entry.

| Entry `type` | What Highwater uses |
| --- | --- |
| `session` | Header: `id`, `cwd`, `timestamp`, `version`, and `parentSession`, the parent's file, for a session made with `/fork` or `/clone`. |
| `message` | `message.role` is `user`, `assistant`, `toolResult` (or `tool`), `system` or `toolDefinition`. An assistant message has `content` blocks (text, thinking, tool calls with `id`, `name` and `arguments`), `provider`, `model`, `api`, `stopReason`, `timestamp`, `usage` and `cost`. A tool result has `toolCallId`, `toolName`, `content` and `isError`. |
| `custom_message`, `branch_summary` | Context added by extensions, and the summary Pi writes when a session moves to another branch. |
| `compaction` | `summary`, `tokensBefore`, `firstKeptEntryId`, and usually `usage`, the usage and cost of the call that wrote the summary. |
| `usage` | A request with its own `kind`, `provider`, `model`, timestamp and usage counters. |
| Others | Ignored for context, including entries with a `type` of `command`. |

## How Highwater reads a session

- **Branch.** Every entry is checked first: duplicate IDs, cycles and missing parents fail the session, including on branches that are not shown. The active branch ends at the last-written entry that has no children, and is followed back through `parentId` to the root.
- **Calls.** Each assistant message on the branch is one model call. Its context is every context item before it on the branch.
- **Turns.** Highwater groups calls after a user entry. Trailing compaction calls and all trailing `usage` requests, including cache warming, are outside the recorded turn. A `usage` request between a new user message and the first assistant call does not start or join that turn. The last assistant response's `stopReason` gives the outcome: `stop` is completed, `error` is failed and `aborted` is interrupted. Elapsed time is estimated from the user entry to that call when both timestamps are valid and in order.
- **Context items.** User messages, assistant messages, tool results, agent-added context from extensions, branch summaries, and the system prompt and tool definitions (see below). A tool result is labelled from its tool call on the selected branch, for example **Write result · filename**.
- **Compaction.** After a `compaction` entry the context is its summary, followed by the branch's entries from `firstKeptEntryId` onwards, which continue as retained items. Items before that point end at the last call before the compaction, and are drawn as the summary's sources. The compaction's rule is `keptFromEntry`.
- **Compaction calls.** A `compaction` entry with `usage` (101 of 102 surveyed) records the call that wrote the summary. It becomes a call before the compaction, with the stop reason `compaction-call`, the previous call's model, and the entry's usage and cost. Pi does not record what it sent: on 95 local compaction calls, the removed items were a median of 2.3 times the call's input, so Pi sends them in a shortened form. The call's context is therefore one item, **Compaction input · not recorded**, sized by its reported input.
- **Forks.** A session made with `/fork` or `/clone` starts with a copy of its parent's entries, which keep their own timestamps, after a header with the time the fork was made. The entries older than the header are the parent's. The fork's first call uses the context formed by the parent's messages, responses, tool results and compactions, with `inherited` metadata on the context items. The calls, their usage and the compactions count only towards the parent session.
- **Failed attempts.** An aborted or errored response with default-zero counters keeps them as placeholder usage (`usage.placeholder`), not as measurements, and its cost is unknown.
- **Unfinished last line.** While Pi is still writing a session, its last line is skipped if it has no trailing newline and is not yet valid JSON. Every completed line must be valid.

## Usage, cost and timing

Pi repeats the last request with a one-token output limit to keep the prompt cache from expiring. It records successful requests as `usage` entries with `kind: "cache_warm"`. Highwater reuses the assistant call's input, without its reply or any messages added since, even if a new user message has arrived. When the provider matches and the recorded model matches the assistant's `model` or `responseModel`, it also reuses the call's model, provider and API.

If the original request is unavailable or a compaction or branch summary has replaced the earlier context, Highwater shows one unrecorded input item. It does the same for other `usage` kinds, which it labels with the recorded kind. Usage attached to tool results and branch summaries is not counted.

Pi records each response's usage (`input`, `output`, `cacheRead`, `cacheWrite`, the one-hour part of cache writes, optional `reasoning`, `totalTokens`) and a cost per component. Output already includes reasoning. Pi calculates its cost from its own built-in rates, including for subscription logins such as `openai-codex`; see [cost assessment](../data-semantics.md#cost-assessment) for how Highwater uses it.

`startedAtMs` is the assistant message's `timestamp` and `recordedAtMs` the entry's. For Pi's built-in APIs, a positive interval between them gives an approximate duration (basis `pi-message-timestamps`) and output rate; see the [analysis API](../data-semantics.md#analysis-api).

### Cache-read share

In **Session details**, Highwater divides total cache reads by total prompt tokens over the same included calls. **Partial** means the percentage covers fewer than all calls after excluding failed-attempt placeholders. The information popover shows both counts. Zero reads over positive input gives 0%. The share is **Unknown** if no calls qualify, the denominator is zero or the sums exceed the safe integer range.

The summary uses complete per-call cache policies, including those that need only two counters. It also accepts exactly `openrouter` and `github-copilot` with `openai-completions`. For these two routes only, it adds `input + cacheRead + cacheWrite` and requires all three counters. It excludes inferred compaction targets and rejects inconsistent counters, such as one-hour writes above total writes or a total that cannot accommodate the prompt and reasoning. When both output and total are present, prompt plus output must equal total. Neither field is required. These additional calls still have no per-call cache policy or chart ratio.

In `@earendil-works/pi-ai` 1.10.0, `dist/providers/openrouter.js` and `dist/providers/github-copilot.js` use the built-in adapter in `dist/api/openai-completions.js`. It subtracts reads and writes from inclusive prompt tokens, clamps input at zero and recalculates the total. Matching totals therefore cannot establish how a custom provider counts tokens. Highwater excludes other unaudited combinations and custom aliases. Session format v3 does not identify the adapter version or reveal whether an extension replaced a built-in adapter. Pi can also default absent upstream counters to zero, so recorded zeros need not be upstream measurements.

## System context

Pi records its system instructions and tool declarations, including later changes to them: changed sections, tools added or removed, and the state saved at each compaction. Highwater replays these into a separate version of the system prompt and of each tool definition for each call. They appear in the River and Composition, but are never counted twice and are never drawn as sources of a compaction summary. Cumulative Composition counts each version only at the calls where it was present, so an old and a new version are never added together for the same call. Versions of the system prompt, and of a tool definition with the same name, are linked as versions of one item when one starts after the previous one ends. The browser works this out, and it changes no estimate or total.

These estimates describe the context Pi meant to send, not the exact request the provider received: the generic JSON of the tool declarations, and the way each provider sends updates partway through a conversation, can differ from what was transmitted. So they are reported as partial. Older sessions can lack this material, and its absence does not mean zero tokens. Provider-reported usage and cost are kept separate from these estimates.

Pi 1.0.4's documentation describes `replace: true`, but its replay code ignores it. Highwater marks the system context as unavailable from that point until a compaction saves a complete state again. A modern recorded tool loadout replaces older standalone declaration records. No earlier prompt is worked out from current installation files or from the gap between reported and estimated input.

## Freshness

A session's analysis is identified by the file's size and modification time when it is read. A file that is being appended to is analysed as it was when the read started, and one that is truncated, replaced or rewritten during the read is read again (see [Reading a file that is being written](../architecture.md#reading-a-file-that-is-being-written)). A rewrite that keeps both size and modification time can go unnoticed, and file system races are not completely ruled out. The session folder is watched for changes.

The catalogue prefers the first ordinary user message and skips extension messages, commands and branch summaries. With no typed or inherited prompt, it shows the first line of the first bb message. It shows a leading skill block as `/skill:<name>` followed by the user’s text. For a fork, it shows up to 100 characters of the first inherited prompt, then ` → ` and the fork’s own first prompt. If the fork’s own prompt is missing or falls beyond the first 1 MiB, it shows the shortened inherited prompt alone. Prompt and assistant-message detection both use that 1 MiB limit. Sessions without an assistant message in that range are unavailable in the catalogue or by direct reference.

The header is the first `session` record in the first five lines, allowing a preceding non-header record. The catalogue applies the `session_info` records it encounters in file order, regardless of branch. It trims `name` and keeps the first 160 characters. A missing, null, empty or whitespace-only name clears the previous name. Malformed records and other non-string values leave the name unchanged.

For unnamed sessions, including those whose names were cleared, the catalogue uses the working directory’s folder name. If the file name without its extension has a non-empty suffix after the last `_`, it appends ` · ` and the first eight characters of that suffix. Without a folder name, it uses the first 48 characters of the file name without its extension.

Names set by `/name`, `--name` or `pi.setSessionName()` are supported; undocumented `title` records are not used as names. Discovery stops once it has found the header, the session’s own prompt and an assistant message, or exhausted the respective searches. It can still read complete lines beyond 1 MiB to finish checking the first five lines for a header. It never continues just to find names. Discovery ignores any `session_info` records beyond the point where it stops reading the file, including renames and clears, so the browser, API and CLI can show an earlier name or a fallback instead. Listings are cached by file size and modification time, so unchanged files are not read again.

Highwater reads each file in full in the background. On Home, **Model**, **Calls**, **Peak input** and **Cost (USD)** cover calls on the active branch that match the selected dates and filters. They exclude abandoned branches.
