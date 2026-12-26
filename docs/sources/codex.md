# Codex sessions

How Highwater reads [OpenAI Codex](https://github.com/openai/codex) session files. For the rules that apply to every source, such as tokenisation and cost, see [data semantics](../data-semantics.md).

Codex's session format is not documented. The rules here come from 326 local session files written by Codex 0.136 to 0.162 between June and October 2026, almost all by the Codex desktop app (`originator` is `Codex Desktop` or `codex_work_desktop`), and from the synthetic fixtures in `fixtures/codex`.

## Where sessions are

Codex keeps its data under `$CODEX_HOME` (default `~/.codex`), which Highwater reads when it exists. `--codex-home` (repeatable) replaces that default.

- **Sessions:** `sessions/<year>/<month>/<day>/rollout-<start time>-<thread ID>.jsonl`. Finished sessions are usually compressed with zstd as `.jsonl.zst` (306 of 312 in the survey). Highwater decompresses them with the pure-Rust `ruzstd` decoder, frame by frame.
- **Archived sessions:** `archived_sessions/`, with the same file names in one folder.
- **Titles:** the last line for a thread in `session_index.jsonl` (`id`, `thread_name`, `updated_at`).
- Only `sessions` and `archived_sessions` are watched for changes; the rest of the folder holds databases and logs that change constantly. A session with no reported call has nothing to chart and is not listed. References are `codex-…`, a hash of the thread ID.

The session table reads the Git branch from `session_meta.payload.git.branch` at discovery, cached by file stamp. Codex records it once at the start; an absent branch stays blank.

## Typed prompts

Highwater records user text from `response_item` messages and `user_message` events in file order. When both records repeat the same text in a turn, it is counted once. Copied history, guardian reviews, injected context and bb messages are left out. A spawned subagent’s initial task can arrive as a user message or an `agent_message` from the parent. Highwater identifies the parent task using `author`, `recipient` and the spawned agent’s `agent_path`, as recorded in local Codex sessions. Messages from other agents are left out.

## Format

Each line is one JSON record, `{timestamp, type, payload}`. Records are split only at `\n`: text inside them can contain Unicode line separators (U+2028), which some line-splitting functions also treat as line ends. An unfinished last line is skipped.

| `type` | What it holds |
| --- | --- |
| `session_meta` | The first line: the thread's `id`, `timestamp`, `cwd`, `cli_version`, `source` and `thread_source`; `base_instructions.text`, the system prompt; and, in some files, `dynamic_tools`, the definitions of tools the Codex app adds. A forked or spawned thread also has `forked_from_id` or `parent_thread_id`. |
| `turn_context` | One per turn: `model`, reasoning `effort`, `cwd`, and the approval and sandbox settings. |
| `response_item` | What the model sees and produces: `message` (role `user`, `developer` or `assistant`), `reasoning`, `function_call` and `custom_tool_call` and their outputs, `web_search_call`, `tool_search_call` and `tool_search_output`, and `agent_message`. |
| `event_msg` | Events for the app. `token_count` carries usage; `task_started` and `task_complete` mark turns. The rest are for the app's display. |
| `compacted` | A compaction, with `replacement_history`, the whole conversation after it. |
| `world_state` | The state Codex builds its own context messages from (AGENTS.md text, skills, permissions, environment). Those messages are also recorded as `response_item`s, so it is not read. |
| `token_usage_record` | Used only to check for repeated usage. It never creates a call or supplies its counts. |
| `inter_agent_communication_metadata` | Not read. |

## Reading sessions

Highwater matches a `task_started` event to `task_complete` or `turn_aborted` by turn ID. If the end event has no `duration_ms`, Highwater estimates elapsed time from the matched event timestamps when both are valid and in order.

Recorded turns without a prompt identify their starter as `compaction` when the first call is a compaction call, otherwise `heartbeat`. Guardian review requests are agent-written user-message items (`sentBy: harness`, `turnStarter: guardianReview`), not user turns. Other known agent context is already represented as custom messages rather than user messages.

- **Calls.** A call starts at a response's first output item (reasoning, an assistant message or a tool call), with the items in context at that point. Its usage comes from the next `token_count` event, which Codex writes after the response's tool outputs. An output item after a tool output, with no `token_count` between them, starts a new call without usage. A `token_count` with no input or output, such as the one written after each compaction, is not a call.
- **Usage.** `last_token_usage` is the call's own usage. OpenAI counts cached input inside `input_tokens` and reasoning inside `output_tokens`, so input is `input_tokens` less `cached_input_tokens` and `cache_write_input_tokens`. The model comes from the latest `turn_context`; the provider is `openai` and the API `openai-responses`.
- **Session cache-read share.** Highwater divides recorded `cached_input_tokens` by `input_tokens` across the same calls, including combined responses and measured compactions. Missing or invalid reads do not count as zero here, even if the per-call figures show zero. Writes can be absent or zero. Highwater excludes positive writes because their meaning is unverified. Reads cannot exceed input, and when output and total are both recorded, input plus output must equal total.
- **Repeated usage.** A positive `token_count` can repeat both `info.last_token_usage` and `info.total_token_usage` without a new `token_usage_record`. Highwater closes the open response but leaves its usage missing only if the previous ordinary call had one matching record with a non-empty response ID and the active turn ID. Its `payload.usage` must match both the previous call's counts and the increase from an earlier cumulative reading in that task. All comparisons require complete, consistent counts for input, cache reads, cache writes, output, reasoning and total tokens. Identical calls with increasing totals still count. Highwater does not carry this evidence across inherited history, task boundaries, compactions, rollbacks or empty or malformed readings. Usage without an open response stays unassigned.
- **Cost.** No cost is recorded. Codex signs in with a ChatGPT plan or an API key, and the file does not say which, so `billing-modes.toml` treats Codex's `openai` calls as a subscription and calculates the cost at the API rate at the rate for API-key use. `codex-auto-review`, the model of guardian reviews, has no public price.
- **System prompt and tools.** `base_instructions` is the system prompt and `dynamic_tools` the app's own tools, both recorded items. Codex's built-in tools (shell, patch and so on) are not recorded (`missingHistoricalToolDefinitions`), so an **Unrecorded request context** item is measured for them, as for Claude Code; see [Claude models](../data-semantics.md#claude-models).
- **Messages.** Codex writes developer messages and records some of its own content as user messages, such as `<environment_context>`, `<codex_internal_context source="goal">` and `# AGENTS.md` blocks. Highwater shows these as **Agent-added context** and uses the tag or heading to label each item. Highwater treats the remaining user messages as the user's own. Images are recorded as `data:` URLs.
- **Tool calls and results.** A response's text and tool calls are one assistant item. Results are matched to their call by `call_id` and labelled from it: `exec_command` with its command, `apply_patch` with its first file, `view_image` with its path. A result is marked as failed when the header Codex writes before its `Output:` line says so: `Process exited with code` with a code other than 0 (`exec_command` and `write_stdin`), `Exit code:` with a code other than 0 (`apply_patch`), or `Script failed` (`exec`), or when it says `aborted by user`. The command's own output is not read for this.
- **Reasoning.** Reasoning is recorded only as `encrypted_content`, so each response's reasoning is a Thinking item sized by its `reasoning_output_tokens`. Within a turn it stays in the context: each call's reported input grows by about the previous call's reasoning tokens (median 1.04 times, over 2,327 calls). Whether it reaches later turns depends on the model. At the first call of a new turn, GPT-5.5's input falls by exactly the reasoning of the turn before (median ratio 0.00, over 233 turns), while for GPT-5.6 and GPT-6 models the reasoning is still there (median 1.1 to 1.3). So reasoning is dropped at the next `task_started` for GPT models before 5.6 and kept until the next compaction for GPT-5.6 and later; a model that is not recognised is treated like the newest ones.
- **Compaction.** `replacement_history` is the whole conversation after the compaction. Items it repeats exactly are retained; its other messages are new items; and its `compaction` item, whose content is encrypted, is the summary, labelled **Compaction summary · encrypted**. The summary has no countable text, so its size is part of the Unrecorded request context measured after the compaction. Its rule is `replacementHistory`.
- **Compaction calls.** Codex 0.167 and later record the compaction's own call: the `compacted` record has a `compaction_response_id`, and its `latest_token_usage_record` is that call's usage. It becomes a call before the compaction, with the stop reason `compaction-call`, priced like any other call. It is sent the whole context: on the 9 surveyed compactions that recorded it, its input equalled the previous call's input and output to within 5%, the rest being Codex's summarising prompt and any tool output since. So its context is every item in context at that point. For eight compaction calls, the survey compared Highwater's context token estimates with the reported input. Two estimates were 5.8% and 16% below their calls' reported input, for a reason not yet found. Earlier versions do not record the call (`missingCompactionUsage`).
- **New context windows.** Codex 0.142.5 to 0.146 can record a compaction with an empty `replacement_history`, sometimes followed straight away by a compaction whose history has no summary. The two are read as one compaction, with a summary standing in for what Codex kept (`unverifiedCompactionRetention`).
- **Web searches.** OpenAI runs a web search inside a response, with further model steps, and the response's usage adds up every step. A response with a `web_search_call` therefore has the stop reason `web-search-aggregate`: its input is shown but not compared with its context, and the Unrecorded request context is never measured at it. The search results are not recorded but stay in the context, about 2,500 tokens a search (median, over 62 responses), and are still there a few calls later. So each such response starts a new Unrecorded request context segment, measured at the next call and covering the response itself.
- **Child sessions.** A guardian review (`source.subagent.other` is `guardian`) is listed as a child session of the thread it reviews (`forked_from_id`), labelled **Guardian review**. A spawned subagent (`source.subagent.thread_spawn`) is listed under `parent_thread_id`, labelled with its nickname and its role or the last part of its path.
- **Inherited history.** A forked or spawned thread's file starts with a copy of its parent's history, including the parent's calls with their usage. Turn and thread IDs are UUIDv7 values, which sort in the order they were made, so the turns whose `task_started` ID sorts before the thread's own ID are the parent's. Their messages, responses and tool results are context for the thread's first call, with the `inherited` metadata; their calls, usage, reasoning and compactions are left out.
- **Inferred boundaries.** Highwater can infer when Codex left out parent history or reset the context without recording it. It does so when a call's reported input is under half its calculated context. That test uses a rough size for each item (characters ÷ 4), which is enough for a gap that size.
  - At a forked or spawned thread's first call, the thread was given little or none of its parent's history (a spawned subagent can be given only its parent's last few turns). The oldest inherited items are left out until the context fits the reported input (`inferredUnsentHistory`).
  - At the first call of a turn otherwise, the context was reset without a compaction record. The earlier conversation is replaced by a stand-in summary labelled **Context reset · inferred from usage**, recorded as a compaction before that call (`inferredContextReset`).

## Accuracy

With the system prompt recorded, most of each call's input is in the file. Over the 11,698 compared calls of the surveyed sessions (103 web-search responses are not compared), the calculated context is a median of 0.1% below the reported input (median absolute difference 0.2%; 90% of calls within 5.3%). About 5% of calls still differ by more than 9%, for the reasons under [Not supported](#not-supported) and in a few sessions for reasons not yet found.

## Not supported

- **Inferred boundaries that are not visible.** A reset or unsent history is only found when the reported input falls under half the calculated context. A smaller gap is shown as it is.
- **`wait` results.** The exec tool's `wait` results are recorded as the full list of output chunks, but the model is sent less (in the surveyed sessions, about 12,000 tokens of a median 18,000). There are too few to work out the rule, so they are counted at their recorded size.
- **Linking a spawned subagent to its tool call.** The parent's `spawn_agent` call is not yet linked to the child session it started; child sessions are linked to their parent thread only.

The catalogue scans until it finds usage and the first eligible prompt or parent task. A fork’s first prompt shows up to 100 characters of the first inherited prompt, then ` → ` and the fork’s own first prompt. If the fork has no prompt of its own, the catalogue shows the shortened inherited prompt alone. A spawned subagent shows the parent’s task when its text is visible. When Codex records only a routing header and encrypted task text, the catalogue uses the fork’s prompts. Guardian reviews have no first prompt.

The session table's estimated cost and its **Model**, **Calls** and **Peak recorded input** come from the same full load of each file, in the background.
