# Changelog

## 1.3.0 – 2026-12-31

- Highwater starts faster by scanning session sources in parallel. If you set, change or clear a Pi session’s name after the first reply, the session list may show an earlier name or a default title instead.

- In bb, Highwater looks up the current thread on demand without reading unrelated transcripts. The `--lazy-discovery` option for `highwater serve` lets local clients look up individual Pi, Claude Code or Codex threads without loading the full session list.

- In the River and the lifespans list, tooltips now show the item’s estimated token count at the call you hover over. They no longer show its serialised size.

- Updated model prices, including OpenCode’s free Crux Alpha model.

## 1.2.3 – 2026-12-30

- The viewer now uses a compact H logo with a transparent background. The bb plugin has a matching icon and logo.

- **Home** groups the date range buttons and highlights the selected range. **Copy view link** briefly shows **Copied** when the link is on the clipboard.

- A ring beside the session count on Home shows progress as Highwater reads sessions.

- The simpler call and item inspectors let you copy diagnostic details. The call summary now shows why the model stopped.

- **Diagnostics** explains how Highwater estimated the token count for a call or item. An item’s estimate can use a different method from the call’s.

- Fixed a bug where the breadcrumbs on Home omitted the selected project.

## 1.2.2 – 2026-12-30

- **Home** now uses the first prompt as the title for unnamed sessions when available. It still shows session IDs beside the agent when available, so you can tell similar sessions apart.

- Fixed a bug where Highwater continued to display a Pi session’s previous name after it had been removed.

## 1.2.1 – 2026-12-27

- **Home** shows progress while reading sessions, then lists sessions even when figures are unavailable. Refreshes keep your place in the list and charts. Continuous writes can still delay updates.

- Home highlights matching prompt text and tells you when search results are incomplete. You can navigate session titles with the keyboard, see session duration and branch history, and list child sessions individually.

- Home remembers your sort order and grouping. Choose **Last 90 days** or clear filters without changing the date range.

- If the session list fails to load at startup, **Retry** or a live update can now open the session you chose on Home or restore a linked view, including the pinned call.

- Highwater no longer counts Codex usage twice when the running total repeats. It marks tool calls as failed when Codex reports an error in the result. In OpenCode sessions, bb messages remain visible without counting as user turns.

- Highwater detects session folders created after startup and picks up changes to VS Code traces and OpenCode sessions more reliably.

- On macOS, the viewer and bb now check for session changes even when file notifications arrive late.

- In the River, you can select adjacent compactions separately. Their markers stay aligned as you zoom or resize the window.

- In **Cache & cost**, **Zoom to these calls** ignores compactions after the last call. The button is disabled if those are the only events in the group.

- Prices now include Claude Opus 5.6, Claude Sonnet 5.6, Gemini Helium and GPT-6.3 Astra through OpenCode.

- The bb plugin installs Highwater in the background, shows when a download is taking longer than ten seconds and offers **Retry** if installation fails. It accepts session lists up to 64 MiB. If you set **Highwater binary** yourself, choose version 0.9.0 or later.

- If another server is using the session cache, Highwater warns you and uses memory until you restart it. Rebuilding session figures and prompt search can take longer and use more memory.

- Session analysis JSON (version 24) no longer includes unused churn, addition and removal shares, token totals by age, missing provider usage counts or duplicate reconciliation and token-turn figures. This does not change what the viewer shows or the format of `report --json`. Highwater recalculates cached session figures and daily statistics after the upgrade.

## 1.2.0 – 2026-12-26

- **Home** shows cost, tokens, cost per prompt and cache-read share across sessions. Compare days, weeks or months, group by project, agent, model or provider, and select an interval to see which sessions contributed. You can define your own project groups and copy a link to a view.

- `highwater` and `highwater serve` now open Home. Use `--latest` or set `HIGHWATER_LATEST=1` to open the most recently changed session instead. View links still open the linked page.

- The searchable session list on Home replaces the separate session picker. Select **Home** or the Highwater logo to return to the list.

- Highwater now counts and labels Pi's cache warming requests. Call, token and cost totals go up for affected Pi sessions, including on Home. Prompt counts stay the same.

- Codex goal continuations are labelled as context added by the agent, not as messages from the user.

- Highwater can analyse a session file while the agent is still writing to it. The bb plugin keeps the last figures visible if a refresh fails and retries temporary failures.

- In narrow windows, the River header has **View call** and **View item** buttons that scroll to the details of the pinned call or selected item.

- In bb, moving the River so that the latest call is out of view stops **Follow latest**.

- Long lists of related items in **Context item** are collapsed until you expand them.

- Prices now include GPT-6.3 Astra and changes on set dates, such as the end of a promotion.

- `highwater report` now labels spending by subagents as **Child sessions**. It says when it could not identify any.

## 1.1.0 – 2026-12-20

- The session summary shows average model calls per user turn. The redesigned **Session details** groups usage and metadata separately and shows the average, median, P90 and maximum for calls, cost and elapsed time per user turn where available. Select a maximum to jump to that turn’s first call.

- `highwater report` shows how much of the direct cost across top-level sessions comes from the most expensive 10% of fully priced user turns. It reports subagent spending separately.

- Session cache-read share now covers OpenCode and more Pi providers. Codex and Copilot summaries no longer count missing reads as zero. **Partial** indicates that the calculation excludes some calls.

- Fixed double counting of repeated Codex usage records.

- **Model call** shows the measured cache-read share and links to the previous call after a significant drop. The River no longer draws input splits or share changes based on missing cache reads.

- The River limits the final turn highlight to its calls, with a minimum width of 12 pixels. Adjacent bands in **Items** view are easier to distinguish in both themes.

- The shorter bb context tooltip marks partial token estimates in the heading.

## 1.0.0 – 2026-12-12

- The viewer shows one session cost. Select **About session cost** to see how Highwater combined recorded charges and estimates.

- Reports reject repeated session references. Suggested `session show` commands use recorded examples, include custom source locations and quote arguments for PowerShell on Windows or a POSIX shell elsewhere.

- `session turns --limit` and `session show --max-tokens` now require positive values.

- Removed `--session-root`. For Pi, use `--pi-root A --no-default-sources`. See the [migration instructions](README.md#options) for other agents and multiple locations.

- The bb plugin is now named **Highwater** without the experimental label. Upgrade plugin 0.8 to at least 0.9 before using Highwater 1.0. Git installs on `^0.9` need a [range update](integrations/bb/README.md#installation-and-upgrades) to receive 1.x.

## 0.9.0 – 2026-12-12

- Added viewer and report walkthroughs, an options table, a glossary and instructions for turning off prompt storage and removing stored prompts.

- `highwater report`, `session show` and `session turns` list matching locations instead of opening the first session when a reference matches more than one.

- The viewer, bb plugin and CLI use the same agent names and distinguish **Peak context** from **Peak recorded input**. Text reports match the viewer's item type and cost labels, and **Cache & cost** uses clearer labels and closes without a separate **Off** button.

- The call inspector shows the cost breakdown recorded by Copilot app and CLI and no longer shows empty cost breakdown fields for OpenCode.

- Cache-miss estimates in `highwater report` now use the one-hour write rate even when the price data has no short write rate.

- The Context River starts in **Item types**. In **Items**, clicking a band pins the call you clicked; **Go to first appearance** pins the first call that included the item. Chart help now names the call and turn buttons.

- The River's **Item details** button is distinct from **Details** in bb's Latest call panel. Use **Back to latest call** to return from the call inspector. bb also explains the thread card's context bar and how to fix a missing binary path, and no longer warns about newer binaries.

- Live update and unfinished turn messages are clearer. Long paths in item lists keep their file names visible, and the inspector prompts wrap without a stray separator.

- CLI help explains how to start the viewer and what the session cache stores. Text reports use the viewer's context item names and point to `highwater session show`; the old `highwater show` command is removed.

- Text reports show cost ranges and amounts below one cent, and say how many calls have no price.

- Start-up errors name the option and affected path or port. If Highwater finds no sessions, the terminal and viewer list the locations checked.

- Default source and skill installation paths are displayed with native separators on Windows.

- Use `--pi-root` to replace Pi's default session folders without turning off other sources. Use `--no-default-sources` to read only the locations you give. `--session-root` still works as before until 1.0. `--vscode-user-dir` now accepts the `User` folder or its parent.

- Session search updates as prompts are indexed, says when results are capped or prompt search fails, and shows a single Clear button.

- The session picker keeps results visible on narrow screens. You can sort with the keyboard, and keyboard focus stays on the same session when figures reorder the rows.

- The session picker's Clear filters button stays on the same row at 1280px with wider Linux fonts.

- The session picker shows progress as figures are read, explains partial figures and child session totals in the row, and hides figure controls when figures are off.

- Session duration uses recorded activity, not the time the log file was last changed or copied.

- Fixed a hang that could stop the session table filling in its figures, and stop VS Code Copilot sessions opening, when Highwater read many VS Code Copilot sessions at once.

- Updated SQLite to fix a security issue when reading a session database that another user can modify, and updated the JSON parser to fix a crash while reading a session.

- Costs for current Claude and OpenAI models that went missing in late October are shown again.

- The session picker can search the prompts you typed in every session. Messages an agent adds, such as bb messages, are left out. Use `--no-prompt-search` to turn search off.

- The session table and header now use the same cost estimate for every agent. The header marks it **partial** when some calls have no price.

- OpenCode and Copilot app and CLI sessions now show turns. Turn statuses and durations are more accurate for Pi, Claude Code and Codex, and the Turn section shows the prompt you typed without text the agent added.

- `highwater report` counts user turns more accurately for OpenCode and Copilot, and marks bb workflow turns as `bbWorkflow`.

- The session table fills in its figures much faster and with much less memory, and keeps them in a local cache so unchanged sessions do not need to be read again after a restart. Use `--session-cache <path>` to choose the cache file, `--no-session-cache` to turn it off, or `--no-session-figures` to skip computing the table's figures. Highwater also starts faster with large OpenCode databases.

- Session listings show typed prompts in preference to messages an agent added, show Claude Code slash commands, and show the inherited prompt for forks. Untitled sessions recorded on Windows show their project folder name on macOS and Linux.

- The bb plugin now requires bb 0.51 or later, and the bb marketplace offers its new releases again. If you installed it from GitHub with `--tag-prefix bb-plugin-`, install it again with `bb plugin install highwater`. Its Context row no longer shows a percentage.

- Building Highwater from source now requires Rust 1.97 or later.

- API: analysis no longer returns `session.harnessSessionCost`, and catalogue `total` now contains `{kind: "estimate", summary}` for all sources, replacing `usd`, `partial`, `sinceMs` and `includesChildren`. New optional fields: `turns[].promptIsTyped`, `session.recordsCostComponents` and `session.callTimingBasis`. `/api/sessions/search` searches typed prompts. Analyses omit `reconstruction` when the reader reports no limitations.

## 0.8.0 – 2026-12-06

- Gemini 3 and Gemini 4 models are counted with the Gemma 4 vocabulary instead of a character estimate. On the samples tested, the mean error per text compared with Gemini's own token counts fell from about 210 tokens to 1.4 for Gemini 3 and 18 for Gemini 4.

- Opus 5 and 5.5, Sonnet 5.5, Haiku 5.5 and Fable 5.1 use a new Claude tokeniser generation in which trailing spaces, tabs and newlines cost nothing. Counts for all 13 measured Claude models now match Anthropic's token counts exactly on the samples tested. Unknown newer Claude models use this generation too.

- Building Highwater from source now requires Rust 1.91 or newer.

- Highwater release archives now include `THIRD_PARTY_NOTICES.md` with licences and attributions for bundled code and data.

- Revealing an item from elsewhere in the page scrolls the Context River into view, so the item can be seen in a narrow layout.

- The bb thread status card's Context row replaces the sparkline with the coloured bar from the summary above the composer. The row fits on one line without overlapping the row above, and its tooltip shows call count, compactions, recent growth and the forecast.

## 0.7.2 – 2026-12-04

- Turn ticks on the Context River are thinner and shorter. When all ticks in view fit, Highwater shows them together. If any two are too close, Highwater hides every tick except the one for the pinned call’s turn, when present. Zoom in to show all ticks once they fit. Previously some ticks in a crowded part of the chart were hidden and others were not.

- When the Context River is scrolled, compaction markers, turn ticks and call labels are hidden as they pass the vertical axis, like the River, instead of staying visible to the chart’s left edge. The **Cache & cost** track’s axis labels stay in view while it scrolls, and its bars are hidden at the axis too.

- The bb plugin’s Context tab header shows the Highwater version. If the plugin’s pinned version and the running binary’s version differ, it shows both, pinned version first, instead of a notice above the session. Hover over the versions for details.

## 0.7.1 – 2026-12-01

- The Context River's call and turn buttons use drawn icons, so all six are centred vertically in every font.

- Turn ticks on the Context River sit under each turn's first call instead of halfway between calls. The pinned call's turn is marked by a band under the call axis and faint lines through the River at its start and end; the previous shading was almost invisible.

- The first and latest call buttons use arrows ending at a bar, and the previous and next turn buttons use double chevrons, the icons media players and chess move lists use for going to the start or end and for a bigger step.

- Hovering a Composition group header shows the group's full name, including headers too narrow for their label.

## 0.7.0 – 2026-11-29

- Show bb thread titles in Context tab mentions and open linked threads in a split pane.

- Add previous and next turn buttons and shortcuts, turn-start ticks and pinned-turn shading on the Context River.

- Recognised turns include usage and cost summaries. The Call inspector's closed **Whole turn** disclosure shows cost, first and last call input, output tokens and failed tool calls. Unfinished turns use **So far**.

- User labels join standalone bracketed tags to the next content line. bb system and inter-thread messages are recognised as harness messages, not user turns. The Turn prompt opens its starting message and shows a two-line preview.

- The Call inspector shows the last turn with calls but no recorded end for Claude Code, Codex, Pi and VS Code Copilot. Counts are labelled so far, and elapsed time stops at the latest recorded entry.

## 0.6.0 – 2026-11-28

- `highwater session list` finds sessions by scope and catalogue text, with references, child counts and JSON output, without analysing them.
- `--harness` reads only the named harness's sessions, making `report --harness` faster. Unknown harness names now produce an error.
- The token-efficiency skill reads the report's new totals first, then uses `highwater session turns` and `highwater session show` to look at a session more closely, and gives the report's current size per session.
- `highwater session turns` lists report turns with costs, breaks, prompt sizes and tool activity, with sorting and pagination. `show` moves to `highwater session show`, keeping the old spelling as a hidden alias. Session commands search only the referenced harness's folders.
- Reports add turn, call and cost totals by starter and each session's three most expensive turns.
- Cache-miss estimates use the one-hour write rate for calls that wrote one-hour entries. Findings also give whole-call costs for missed calls and their total.
- Copilot reports use recorded token-detail charges for input cost components, including compactions. In the new JSON fields, costs are rounded to four decimal places and breaks before cache rewrites are given in whole seconds. Text reports show costs in dollars and cents.
- Reports add input costs, context-size costs, cache rewrites and the ten most expensive items with full IDs.
- Report schema version 2 adds `turns` for all requests and counts only requests the user started in `userTurns` and carried context age. Recorded turns keep messages sent during a request together; harness notifications and injected context are not user turns.
- `highwater show` includes the producing tool's name and arguments, selects lines with `--lines` or `--grep` and `--around`, and gives a character `--offset` to continue cut output. Missing item IDs now point to the report's findings and `largestItems`.
- A Claude Code session copied from another, such as a bb fork, counts only its own calls. The copied history is context for its first call, as for Pi and Codex forks, and the session shows **Forked from** its source. Reports no longer count copied calls more than once.
- The session table shows each session's Git branch under its project, so sessions in different worktrees of the same repository can be told apart. In narrow windows it follows the project name under the title. Search matches every recorded branch. Sessions that used several branches show the last one and list all of them in a tooltip. Claude Code, Codex and Copilot provide branches; sessions without one stay blank. The list API adds optional `gitBranch` and, for several branches, `gitBranches`.
- The session table has **Model**, **Calls** and **Peak input** columns and a **Model** filter, for finding the sessions run on a model or the biggest sessions. **Calls** counts the same calls as the session summary's **Model calls**. **Peak input** is the largest input any one call recorded, which is not the same as the summary's **Peak calculated context**. A session that used several models shows the one with the most calls, followed by the number of others, and matches the filter for any of them. With child sessions hidden, a session's figures include its child sessions'. The figures fill in as each session is read, like costs. Costs and figures are now read for the most recently changed sessions first, several sessions at a time. Narrower windows leave out some columns. The session list's `calls` field gives the model call count, peak recorded input and call counts per model.
- A Codex guardian review no longer shows the review request Codex wrote as its first prompt.
- A Claude Code session started with a skill command, as T3 Code and Claude Code record it, shows the command as its first prompt, such as `/review-source-refresh-pr`.
- `highwater serve`, `report` and `show` find Pi sessions in Pi's configured session folder (`PI_CODING_AGENT_SESSION_DIR` or `sessionDir` in Pi's settings) and the sessions bb runs through Pi, as well as `~/.pi/agent/sessions`. `--session-root` can be given more than once.
- Sessions are chosen with one **Session** button, which opens a table of sessions. The table sorts by any column, filters by harness, project, last change and cost, and its search matches each word separately against the title, project, working directory, first prompt and session ID. Each row shows the session's first prompt under its title. With child sessions hidden, a session's cost includes its child sessions' costs unless its harness's total already includes them. Only the sort order and the **Child sessions** setting are remembered between visits.
- The session list gives each session's first user prompt (`firstPrompt`), cut to 300 characters, for Pi, Claude Code, Codex, OpenCode, Copilot and VS Code Copilot. A Pi session started with a skill shows it as `/skill:<name>` followed by any text typed after it. Costs that already include child sessions, such as Claude Code's own totals, are marked `includesChildren`.
- Pi sessions use the name set with `/name`, `--name` or an extension. Pi sessions with no assistant response are no longer listed, as for Claude Code and Codex. A Pi session file with another record before its header is now read correctly.
- Claude Code sessions are dated by their last conversation record, not the transcript file's modification time. Claude Code adds records to old transcripts, which moved sessions not used for weeks to the top of the session picker and into `highwater report --last`.
- In the River, a Pi compaction's removed items flow into its compaction call's band again, that band flows into the summary, and the retained items continue across the call. Since 0.5.4 the compaction call separated them, and no flows were drawn. A compaction's marker, in the River and the events lane, is now on the compaction's own call when it has one, and the reported-input line starts again at each compaction instead of running across it.
- Cost estimates use model prices from 28 November 2026.

## 0.5.7 – 2026-11-26

- The Call inspector shows a **Turn** section for Claude Code sessions run through the Agent SDK, as in BB, which do not record their turns. As for Pi, Highwater groups the calls between user messages and estimates each turn's elapsed time from its timestamps.

## 0.5.6 – 2026-11-24

- In a context item's **Content preview**, **Show more** loads up to 8 KiB of the item's recorded text, and **Load more** adds the next page of a longer item.
- The Call inspector shows a **Turn** section for Pi turns too, with the user prompt, recorded call counts, the pinned call's position in the turn and an estimate of the turn's elapsed time.
- A Codex fork shows a **Forked from** link to the session it was forked from.
- Claude Code, Codex, Copilot, VS Code Copilot and Pi sessions keep a compaction's marker and details when no later call reads its summary, such as a compaction replaced by another one or one at the end of the session. Before, the River left these compactions out.
- `highwater report` recognises each harness's own shell and file-reading tools. A tool that takes a command but is not the harness's shell tool, such as Claude Code's Monitor, no longer counts as a shell command, and Copilot's view tool is compared by the path it read.
- In narrow windows, the vertical scale and display controls stay above the chart instead of moving into a **View** menu. Zoom, **Fit all**, **Latest** and **Go to call** are under **Zoom & jump** (previously **More**) only until they fit on one row.
- The BB plugin uses a Highwater executable on the agent machine's PATH when it is the plugin's version or newer, and downloads the pinned release only when there is none.
- In BB, **Follow latest** shows a green dot when the Context tab is up to date and an amber dot while it updates, the context summary above the composer shows the Highwater gauge icon, and the Context tab fills the side panel's height.

## 0.5.5 – 2026-11-21

- Find Pi sessions in BB's current provider directory. Threads with transcripts in the legacy directory still open.
- Use BB's side-pane background in the Highwater Context tab.

## 0.5.4 – 2026-11-21

- The BB status bar shows the latest recorded call's estimated input by item type beside BB's context-window usage percentage. Hover or focus to see percentage shares and token counts. Turn off **Show context summary** in Highwater's plugin settings to hide the summary in both layouts.
- Highwater labels instructions, environment details and other context supplied by the coding agent or its extensions as **Agent-added context**.
- The Call inspector shows a **Turn** section for recognised Codex, Claude Code and VS Code Copilot turns, with whole-turn elapsed time where available, recorded call counts and the pinned call’s position in the turn.
- VS Code Copilot sessions explain when trace coverage is missing, partial or unreadable, and which details are unavailable as a result.
- The session picker shows costs in the background as they become available. Codex shows an estimated API-equivalent cost instead of a recorded charge. Sessions without a cost are labelled **Cost unknown**.
- `highwater report` gives each session's compaction calls and their cost (`compactionCalls`), and its cache-miss finding no longer counts a compaction's own call as a miss.
- Selecting a compaction's summary shows how the harness decided what to keep and what it recorded about the compaction: what started it, when, how long it took, what it removed and kept, and its own call. The events lane's compaction marker opens the same details, and a dashed line shows the calls a background compaction ran over.
- The call that writes a compaction summary is shown and counted in costs for Pi, Copilot, and Codex 0.167 and later, which record it. Before, those sessions' totals left it out. The call details label it as the compaction's own call.
- Highwater reads sessions from the GitHub Copilot desktop app and the Copilot CLI, found in `$COPILOT_HOME` (default `~/.copilot`) or the folders given with `--copilot-home`. Each call shows its usage, what Copilot charged for it and how long it took. Compactions, including those Copilot runs in the background, keep the messages Copilot kept. Session details shows Copilot's own running total at its last usage checkpoint. Subagents' calls are not shown yet.

## 0.5.3 – 2026-11-17

- Claude Code sessions compacted with `/compact` in Claude Code 2.1.304 open again. Their compaction marker points to a record that is not in the transcript, which made Highwater report "source session is invalid"; the conversation now continues from the record before the marker, with a notice.
- The header shows the title with the theme choice on the right. The harness and session menus and **Child sessions** share the next row, with the status line below. The menus' labels are read out to screen readers but no longer shown, and Light, Dark and Auto are three small icons (sun, moon and half-filled circle).

## 0.5.2 – 2026-11-16

- In a window 760 pixels wide or less, the viewer shows the session summary on one line. At 520 pixels or less it also keeps less-used chart controls in **More** and **View** menus, so the chart starts higher up, opens Composition in **List**, and gives Context lifespans full-width labels and a **Filter and sort** menu.
- Context lifespans shows 50 items at a time instead of 200.
- Chart help has a close button, and closes on Escape or a click outside it.
- The chart's legends stay in view when a zoomed chart is scrolled, instead of scrolling away with the first call.
- The viewer has Light, Dark and Auto themes, chosen above the session picker and remembered between visits. Auto follows the system setting. Chart colours are adjusted for each theme, and each item keeps its colour when the theme changes.
- Add an optional bb plugin with a live Context tab and compact summary for Pi, Claude Code and Codex threads. It reuses the standalone session view, follows bb's theme, and preserves selections across updates to the same session. A Latest call panel above the chart summarises the newest call: its input and change since the previous call, cost, added and dropped items, tools and largest items in context.
- Provision a pinned Highwater binary automatically on the agent machine, verifying archive and executable checksums before use. Cache it privately for offline use, and allow an explicit binary override. Plugin releases are tagged `bb-plugin-vX.Y.Z` and use the Highwater binary of the same version. Analyses travel through the user's bb server to their client.

## 0.5.1 – 2026-11-09

- Each entry in the session picker shows when its session last changed, which is the order the list is sorted in. Before, it showed when the session started, so the dates looked out of order.

## 0.5.0 – 2026-10-31

- `highwater report` has four new findings:
  - `cacheMiss`: calls that read much less from the cache than the call before, outside a compaction, and whether each followed a pause longer than the cache lifetime.
  - `repeatedResultInContext`: tool results of at least 1,000 tokens that are identical to an earlier result still in context, such as a file read again before it was edited.
  - `largeUnlimitedOutput`: shell commands such as `cat`, `git diff` and `rg`, and search tools, that returned at least 5,000 tokens without limiting their output, in each session and across sessions.
  - `fixedOverhead`: for each harness, how large its sessions' prompts are before any work, what the system prompt, tool definitions and the harness's own messages cost as a share of input and of all cost, and their most expensive parts, with how often each defined tool was used.
- The `token-efficiency` skill explains the new findings and what to suggest for each.
- `repeatedCommand` findings count runs whose result is identical to an earlier run's. Before, results from different calls never matched, so the count was always 0.
- Codex tool results are marked as failed when Codex's output header says the command exited with a code other than 0, the script failed or the user stopped it. Before, no Codex result was counted as failed.
- Report JSON token subtotals keep unavailable values as `null`, include total-only prompt input and give coverage for each field. Average context uses only calls with complete recorded prompt totals, keeps a measured zero and gives its contributing-call count in the `carriedContext` finding. Text reports say when an average leaves out calls.

## 0.4.0 – 2026-10-19

- `highwater report` summarises where recent sessions spent tokens, as text or JSON, without starting the viewer. It shows each session's usage and cost, what made up its context, and its most expensive tools and shell commands, with commands grouped by program. It also shows how much input came from conversation several user turns earlier and which large tool results stayed in context for many calls. It lists commands run repeatedly within or across sessions, including commands run again after a compaction removed their results. By default it covers the 10 most recent sessions in the current directory's git repository and its worktrees. The JSON format (`--json`) is new and may still change in 0.4 releases.
- `highwater show` prints one item from a session, such as a tool result a report points to.
- `highwater skill print` and `highwater skill install` provide the `token-efficiency` agent skill, which runs the report and suggests ways to spend fewer tokens. `skill install` writes it to `~/.agents/skills` by default, to `~/.claude/skills` with `--agent claude-code`, or to the current repository's folder with `--project`.
- The viewer is now the `highwater serve` command. It is the default, so `highwater` on its own, or with the viewer's options, works as before. `highwater --help` lists the commands, and `highwater serve --help` the viewer's options.
- A Pi session made with `/fork` or `/clone` no longer counts its parent's calls, usage and compactions as its own. The history it copied from the parent is the context of its first call.

## 0.3.0 – 2026-10-18

- Reads OpenAI Codex sessions from `$CODEX_HOME` (default `~/.codex`), or the folders given with `--codex-home`, including archived and zstd-compressed session files, with titles from Codex's session index. Guardian reviews and spawned subagents are listed as child sessions.
- Codex calls take their usage from Codex's token counts, with cached input separated. The system prompt and the Codex app's tools are shown as recorded items; encrypted reasoning is sized by its reported tokens and kept across turns for GPT-5.6 and later models. Compactions show what Codex kept and an encrypted summary. Forked and spawned threads start with their parent's history as context, without repeating the parent's calls.
- A Codex response that ran web searches reports the usage of several requests together, so its input is not compared with its context, and the search results it keeps are measured as Unrecorded request context.
- Where a Codex thread was given little of its parent's history, or its context was reset without a compaction record, Highwater infers the boundary from the reported input and says so in the coverage note.
- Codex calls are priced at the API-equivalent rate, as Claude Code's are.

## 0.2.0 – 2026-10-17

- Child sessions (OpenCode child sessions and Claude Code subagents) are linked to their parents. The session picker leaves them out unless **Child sessions** is ticked, and then lists each one under the session that started it. A session's summary lists its child sessions, a child session links back to the tool call in its parent that started it, and that tool call's result links to the child session.
- In the River's Items view, bands next to each other no longer share a colour while one of the ten colours is free. Items view, Composition and Context lifespans give each item the same colour.
- An item that takes the place of an earlier one keeps that item's colour and place in the River: a new version of a system prompt or tool definition, the Unrecorded request context measured again after a compaction or a change of model, and an attachment Claude Code sends again after a compaction.
- Items removed by a compaction are described as removed at the compaction, and the summary as replacing them, instead of "structurally replaced".
- The startup line gives the number of sessions found for each harness, and how many of them are child sessions.
- The README lists Homebrew as a way to install.

## 0.1.0 – 2026-10-16

The first release.

- Reads Pi JSON Lines sessions, OpenCode SQLite databases, Claude Code CLI transcripts (including subagents) and VS Code Copilot Chat sessions with their trace records.
- Context River: each context item's estimated size at every model call, with compactions, versions of the system prompt and tool definitions, the input each call reported, zoom, pan and keyboard navigation.
- Composition at one call or across the session, as a treemap or a ranked list.
- Context lifespans, searchable and filterable.
- Cache and cost track, with each call's recorded cost, an estimate from bundled models.dev price data, or an API-equivalent cost for calls covered by a subscription.
- Live updates while a session is being written, and shareable view links.
- Local token counting with OpenAI tokenisers, reconstructed Claude tokenisers and a character estimate.
- Prebuilt binaries for macOS, Linux and Windows, and installs with Nix or Cargo.
