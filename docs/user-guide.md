# Highwater user guide

How to open sessions and read the Context River, Composition and lifespans views. For what the numbers mean and where they come from, see [data semantics](data-semantics.md).

## Opening a session

Open the URL Highwater prints when it starts. The server listens only on `127.0.0.1` and never changes session files. It also rejects any request whose `Host` (or `Origin`, when present) is not `127.0.0.1` or `localhost` on its own port, so a web page cannot use DNS rebinding to read your sessions.

The **Session** button shows the open session’s title, project and last-changed time. Click it to open the session table, or type while it has focus to start searching. Column headings sort the table. Press Down in search to move to the first row, or Up from the first row to return to search. Use ↑/↓, Home and End to move between rows, and Enter or a click to open a session. Typing on a row returns to search. Escape closes the table without changing the River’s selection.

The table contains the **Agent** menu, **Child sessions** checkbox, search, project, model, changed-time and cost filters. Search words can match different fields, including the directory, first prompt, models and session ID. Filters never switch the open session; a note explains when it is hidden. The button counts active filters, including the agent but not child sessions. **Clear filters** resets all filters except **Child sessions**. Only the sort order and **Child sessions** setting are remembered between visits. Search, agent, project, model, changed-time and cost filters start at their defaults. Startup still opens the view link’s session, or otherwise the most recently changed session.

With a server that supports prompt search and has it enabled, the picker also searches across the prompts you typed in each session. A matching row shows a short excerpt with the matching words highlighted below the session title and details. **Prompts indexed** shows how much of the catalogue has been indexed so far.

OpenCode sessions can appear before their first prompts. Highwater reads the prompts in the background and adds them a few seconds later if it finds them. Search can match those prompts once they appear. If you edit or revert a first prompt in OpenCode, Highwater keeps the previous text until you restart it. Deleting the session in OpenCode or replacing its database clears the remembered prompt.

With child sessions hidden, a parent row adds the costs and call figures from all its descendants and shows how many child sessions it includes. The session header always covers only the open session. Tick **Child sessions** to see each session's own figures in the table.

**Cost** adds the recorded charges or API-rate estimates for the model calls shown in the session. It includes what subscription calls would have cost. It leaves out Claude Code title and compaction calls that the transcript does not record, calls on Pi's abandoned branches, Copilot app and CLI subagent calls, and VS Code Copilot Chat's own calls for tasks such as generating titles, writing progress messages and grouping tools. The session table and header use the same estimate for each session.

The row explains **Partial** figures: some calls could not be priced or some sessions have no figures yet. **Pending** means figures are still being read. **Unknown** or **Unavailable** means no value was found after checking. The picker shows how many sessions have been checked. All dollar amounts in Highwater are in US dollars (USD). Session costs are shown to the nearest cent, and call costs show up to four decimal places. Small positive amounts are shown as `<$0.01` or `<$0.0001` rather than zero. Highwater reads uncached sessions in order of most recent change.

**Cost**, **Model**, **Calls** and **Peak recorded input** appear after Highwater reads a session or finds its figures in the cache. **Calls** is the number of model calls, counted as in the session summary's **Model calls**. **Model** is the model with the most calls, followed by "+1", "+2" and so on when the session used others. Hover over it to see every model and its number of calls. Sorting by **Model** orders sessions by that main model, then by their number of calls. The **Model** filter keeps the sessions that used the chosen model for any call. **Peak recorded input** is the largest input that any one call recorded: uncached input, cache reads and cache writes together. It is not the summary's **Peak context**, which is Highwater's own token estimate of each call's context and needs the whole session to be analysed. The two can differ because the recorded input includes parts of the request Highwater cannot see, such as system prompts and tool definitions, and because the estimate's tokeniser is not the provider's. A call that recorded only part of its input is left out of **Peak recorded input**.

While a session file is still being written, the table shows figures from the latest complete read when available. Highwater updates them once the file has not changed for 2 seconds.

With `highwater serve --no-session-figures` or `HIGHWATER_NO_SESSION_FIGURES=1`, the picker hides **Cost**, **Model**, **Calls**, **Peak recorded input** and **Duration**, as well as the cost and model filters. You can still open and analyse sessions. Highwater also disables prompt search and leaves the cache unopened.

Highwater keeps a SQLite cache named `sessions-<hash>.db` for each set of session sources. It stores session references, file fingerprints and the figures in those columns, including when a figure is unavailable. With prompt search enabled, it also stores copies of your typed prompts and a full-text index. Highwater computes OpenCode figures on each start. The cache folder is `$XDG_CACHE_HOME/highwater` or `~/.cache/highwater` on Linux, `~/Library/Caches/highwater` on macOS and `%LOCALAPPDATA%\highwater` on Windows. Each source configuration leaves its cache file and the accompanying `.lock` and `.lock.readers` files in that folder. It is safe to delete those files when all servers using them are stopped. Highwater rebuilds them as needed.

Use `--session-cache <path>` or set `HIGHWATER_SESSION_CACHE` to choose a different file. Use `--no-session-cache` or `HIGHWATER_NO_SESSION_CACHE=1` to compute figures and build the prompt index in memory on every start. Highwater also builds the index in memory if it cannot use the disk cache.

The server's [prompt search API](data-semantics.md#prompt-search-api) searches the typed prompts Highwater can recover from each session. It includes recorded queued prompts and slash commands where the source preserves them. It excludes assistant replies, tool results, messages marked as bb or agent traffic, inherited prompts and tasks written by a parent agent. It skips OpenCode child sessions and excludes OpenCode's injected skill text, working directory changes and shell execution records. Prompt coverage can end before a final unanswered message or omit a rewound branch when the source reader omits those records. Some tasks sent from one bb thread to another are stored as ordinary prompts and can appear in search.

Use `--no-prompt-search` or `HIGHWATER_NO_PROMPT_SEARCH=1` to disable the API and stop indexing prompts. A server with prompt search disabled drops the prompt tables when it becomes the cache writer. To remove the cache files themselves, stop the servers using them and delete the files.

**Duration** is the time between the recorded session start and the latest recorded activity. It shows **Pending** while Highwater reads figures if there is no recorded activity time yet. It shows **Unknown** if either time is still missing after the read. It does not use the file's last change time.

The table shows fewer columns when the picker has less room. The count on the session button includes an active search. The **Filters (n)** button counts only the active filters. Neither count includes the **Child sessions** display preference.

| Picker width | What changes |
| --- | --- |
| 1,150 pixels or less | **Agent**, **Duration** and **Peak recorded input** are hidden. |
| 820 pixels or less | **Calls** is hidden, and the project moves under the title. |
| 650 pixels or less | Use **Filters (n)** to open the filter controls. |
| 510 pixels or less | The title uses the full row width, with the last-changed time and cost underneath. Use **Sort by** and the direction button to sort. |

The **Project** column shows each session's Git branch under the project name, which tells apart sessions in different worktrees of the same repository. When the Project column is hidden, the branch follows the project name under the title. Search matches every branch a session recorded, while the **Project** filter still groups sessions by project name. If a session used several branches, the last one is shown and its tooltip lists them all. Claude Code, Codex and Copilot app and CLI record the branch; Pi, OpenCode and VS Code Copilot Chat do not, so their sessions show none. Highwater does not look up the branch a folder has checked out now.

When the list mixes agents, each entry names the agent that recorded it.

**Child sessions.** An OpenCode child session, a Claude Code subagent, or a Codex guardian review or spawned subagent is its own session, labelled **child session** (followed by the subagent's type for Claude Code and Codex), and its context is not merged into the parent's. The table leaves child sessions out unless **Child sessions** is ticked; then each one is indented under its parent when sorted by last changed, and a search that matches a child session also shows the sessions above it. A child session whose parent is not listed is shown at the top level. Under the session summary, a session lists its child sessions and a child session links to its parent. That link opens the parent with the tool call that started the child selected. In the parent, the item details of that tool call's result link to the child session. The chart’s figures cover only the open session; the table combines descendant costs when child sessions are hidden. If the same native session ID appears in two OpenCode databases, Highwater refuses to open it rather than pick one copy.

A Codex fork shows a **Forked from** link under its session summary when the source session is available. If an intermediate session made no calls, the link opens the nearest earlier session that has a chart.

Going back to a session you viewed recently shows the analysis the browser kept, then checks with the server in the background whether it has changed. If that check fails, the kept view stays and a warning appears.

## In bb

The optional [bb plugin](../integrations/bb/README.md) shows the current Pi, Claude Code or Codex thread. Select **Context** above the composer or in the thread context card, or choose **+ → Context** in the right panel. The summary above the composer shows a coloured bar of the latest call's input by item type and bb's current context usage as a percentage. Hover over it to see each item type's share. The card row shows the bar and the context usage in tokens. Its tooltip also shows the usage percentage, model calls and compactions. The tab contains the summary, River, Composition, inspector and lifespans described below.

The plugin first checks for a Highwater executable on the agent machine’s PATH that is the pinned version or newer. If it cannot use that executable, it downloads a pinned, checksum-verified release and caches it for offline use. The **Highwater binary** plugin setting can select an existing executable instead. Download or startup errors show a message and Retry. The view follows bb's theme, updates from thread events and pauses analysis requests while hidden. A **Latest call** panel above the chart shows the newest call's input and its change since the previous call, its cost, the items it added or dropped (largest first, with estimated tokens and a total for each), the tools invoked after it and the largest items in its context. Choose **Details** to open the model call inspector, then **Back to latest call** to return without changing the selection. While **Follow latest** is on, each new call becomes the pinned call, and the River shows the most recent calls that fit at about 4 pixels per call (the whole session when it fits); **Fit all** shows the whole session. The tab starts with the **Visible calls** scale, so recent calls fill the chart's height; choose **Session scale** to compare with the whole session, and the tab remembers your choice. The tab uses smaller text and controls than the standalone viewer, to match bb. Pinning another call stops following, and the panel then shows the pinned call. While following, **Clear selection** and Escape clear only a selected item; the newest call stays pinned; select **Follow latest** to resume. **Follow latest** is highlighted while it is on, with a green dot when the view is up to date and an amber dot while it updates. Selecting it again stops following without changing the pinned call. When you edit a message or clear the thread's context, the plugin looks up the session for that thread again.

Analyses include session previews and travel through the bb server to your client. The download service receives no session content. Standalone theme controls and view links do not apply to the embedded tab. The [plugin README](../integrations/bb/README.md) describes platform validation and remote-access limitations. It also lists the limits on analysis size, the size of each piece sent through bb and how long a transfer stays open.

## Theme

Use the three icons at the top right to choose the appearance: the sun for Light, the moon for Dark and the half-filled circle for Auto. Auto is the default and follows changes to your operating system appearance. Dark and Light stay selected regardless of the system setting.

Your choice is saved in this browser for future visits. It does not change the session, selected item, pinned call or chart position, and is not included in shared view links. If the browser blocks local storage, the choice still works for the current visit.

## Narrow windows

When the view is 760 pixels wide or less, the session summary shows calls, items, peak context and cost in a compact row that can wrap, and the Latest call panel in bb shows its lists one above the other. At 540 pixels or less (510 pixels in bb, whose controls are smaller), such as in a narrow bb side panel or on a phone, zoom controls and **Fit all** are under **Zoom**. The call field stays on the toolbar between the previous and next call buttons. The vertical scale and display controls wrap above the chart when they need more room. Wider views show the navigation controls on one row and the vertical scale and display controls on another. When the River panel is narrow, chart help becomes **?**, **Copy view link** becomes **Copy link**, and **Clear selection** becomes **Clear**. Composition opens in **List**, which shows every item, unless you choose **Treemap**. Context lifespans shows each item's label on its own line, up to two lines, above its bar, and its search, item type, sort and scope controls are under **Filter and sort**, which shows how many filters are active. Escape or a click elsewhere closes these menus.

## The session summary

The summary shows the number of model calls and context items, the peak context, and the cost.

**Cost** is the session's cost at API rates: each call's recorded cost, or an estimate at the provider's rate on the call's date. Calls covered by a subscription, such as a ChatGPT plan, are priced at what they would have cost. When a session has both kinds of call, a line underneath splits the cost into what was billed per token and what a subscription covered. Calls without a price, and failed attempts, are counted under the amount. The Cost tile's note lists the price sources; see [cost assessment](data-semantics.md#cost-assessment) for the rules.

**Estimates: good / partial / rough** rates the River's token estimates by how closely they match the input the provider reported: within 2% on the median is good, within 10% partial. When nothing can be compared, it rates them by how the tokens were counted. Its note explains the rating and lists what the agent does not record.

**Session details** opens to show:

- separate costs for calls billed per token and calls covered by a subscription, where available, and an explanation of which calls contribute to the cost;
- the cost the agent recorded for those calls, or that it recorded none;
- token usage across all calls, cache-read share, compactions, model and provider, and session metadata;
- a closed **Diagnostics** section with the estimator's own figures: usage and estimate coverage, token-turns, reconciliation, tokeniser methods and profiles.

## The Context River

Each band is a context item, drawn at its estimated size at every model call it was present for. Calls run left to right. In **Items** view, bands that are next to each other at any call never share a colour while one of the ten colours is free. New items in a live session don't change the colours already shown, and an item that takes the place of an earlier one keeps that item's colour and place in the stack: a new version (see **Versions**), the Unrecorded request context measured again after a compaction or a change of model, and an attachment Claude Code sends again after a compaction.

**Moving around.** Moving the pointer over the chart moves a crosshair to the nearest call. The toolbar shows the visible call range and has **‹ / ›** buttons to step between calls, zoom controls, **Fit all**, **Latest**, and a **Go to call** field. Drag across an area to zoom to it, scroll sideways or Shift-drag to pan, and pinch or use a modifier key with the scroll wheel to zoom.

- **← / →** step between calls, and so do **h / l** while the River has focus. Text fields, IME input, modifier shortcuts and tab lists keep their own keys, and Composition does not react to these shortcuts.
- Stepping keeps the selected item, even when it is not present at the new call, and keeps the zoom. It moves the view only when the new call is near or past the edge. With no pinned call, the Fit all view steps forward from the first call; a zoomed or scrolled view steps from the call nearest its centre.
- **Go to call** pins the call you type, keeps the selected item and zoom (including Fit all), and moves the call into view when needed. Escape in the field cancels the entry without clearing the pin or item.

**Scale and display.** Under the toolbar, **Vertical scale** and **Display** are always shown. **Session scale**, the default, keeps band heights comparable across the whole session. **Visible calls** scales to the calls in view, including points interpolated at the edges, so heights change as you pan or zoom; read the axis before comparing heights. **Display** switches between **Items** and **Item types**. **Item types** is the default unless you have saved a different preference or opened a view link that specifies a display. When token counts are not available for a session, the axis says it is showing placeholder sizes, not tokens.

**Selecting.** Click empty chart space or a call label to pin that call's details; the selected item stays selected. In **Items** view, click a band to select its item and pin the call under the pointer. Focus a band and press Enter or Space to select its item and pin its first appearance instead. **Go to first appearance** in the item details pins the first call that included the item, which is not necessarily the call that created it. Selecting never pans or zooms. Only the selected band is outlined; other bands keep their normal opacity. Hovering a band shows a preview of the item.

In a narrow view, use **Item details** in the River header to go to the selected item's inspector. In the context item’s **Content preview**, select **Show more** to load up to 8 KiB of its recorded text. For longer items, **Load more** adds the next page. Each request reads the selected item from the saved session. Content missing from the session stays unavailable.

**Reported input.** Where the provider recorded each call's input, a dashed **Reported input** line shows it, and hatched **Unreconciled input** fills the gap between the stacked estimates and that line. Both appear in either display mode and either scale. The line breaks where a call has no comparable figure, and at each compaction. Estimates above the reported input are never shrunk to fit. The gap is an approximate difference, not missing items, and it does not change item counts, lifetimes, token-turns, Composition or costs.

**Versions.** A request carries one system prompt and one definition per tool, so when a new one replaces the previous one, Highwater shows them as versions of one item. Versions share a colour and a place in the stack, and each version's band runs into the next. A contrasting mark shows where the system prompt changes; tool definitions are too thin to mark.

**Turns.** Use **Previous turn** and **Next turn**, Shift+← / Shift+→ or H / L to move between recognised turns. Use **First call** and **Latest call** to pin the endpoints of the session instead. Previous turn pins the current turn’s first call, or the previous turn’s first call when already at the start. Next turn pins the next turn’s first call. With no pin, navigation uses the visible centre; at Fit all, Next turn starts at the first turn. Calls outside recognised turns are skipped, and sessions without turns hide the buttons. Ticks on the call axis mark the first call of each turn; hover for the prompt. While any two ticks in view are too close together, only the pinned call’s turn keeps its tick; zoom in to show the rest. A band under the call axis and faint lines through the River mark the pinned call’s turn.

**Compaction.** In **Items** view, faint colour-blended flows join the items a compaction removed to the summary's band, and retained items carry on unchanged. The flows show that the summary took the place of those items. They do not show how much of an item's content the summary kept, or how many of the summary's tokens came from each item. Hovering or selecting a removed item highlights its flow, and selecting the summary lightly highlights all of its incoming flows. If the compaction's own call comes just before the summary, the marker sits on that call. Otherwise, the marker sits between the calls on either side of the compaction. Pi's compaction call contains only the compaction's input, which is not recorded: the removed items flow into that call's band, it flows into the summary, and the retained items flow across it. **Item types** view does not draw flows. A summary that no call reads has no band, but its compaction still has an event marker.

**Compaction details.** Selecting a compaction's summary shows, under **Compaction**, how the agent decided what to keep, in one sentence with the numbers filled in, for example "Copilot app and CLI kept the last 6 messages from when the compaction started, and the 4 messages added while it ran." Below it, you can see whether compaction started automatically or at the user's request, any focus the user gave it, when it was applied, which items it removed and kept, the agent's own message and token counts, and the compaction's own call. For background compactions, you can also see when they started and how long they took, where recorded. That call is the one that wrote the summary: where the agent records it, it is a call of its own just before the compaction, priced and counted in the session's cost, with **Inspect the compaction's call** to open it. An agent that records less shows fewer rows; the source pages list what each records.

**Item types.** This view draws one band per item type, with fixed colours shared with its legend: user messages blue, tool results gold, assistant messages teal, compaction summaries lavender, and distinct colours for the rest. The colours identify item types, not cache status. Items view, Composition and Context lifespans give each item the same colour. Hovering an item type's band shows its tokens at that call and how many items it has. Clicking the band, or pressing Enter on it, opens a breakdown of its items beside it without scrolling the page. Scrolling the page or the chart closes the breakdown, though its own item list can scroll, and Escape or **Close** returns focus to the band.

## Cache & cost

The **▸ Cache & cost** disclosure under the River starts closed. Open it to choose **Cache** or **Cost**, and for Cache, **Tokens** or **Share (%)**. Closing it keeps your last choices for next time.

- **Cache** shows each call's cache reads, cache writes and fresh input, where the agent's usage figures support it. Missing, partial, unsupported and measured-zero calls are each marked differently.
- **Cost** shows each call's assessed cost. Calls covered by a subscription use hollow, dashed marks in their own colour, and a shaded bar marks a cost that is a range.

Neither cache figures nor costs are divided among items. The track shares the River's call axis. Compactions, model or provider changes, and large changes in cache-read share appear in a separate events lane; markers that would overlap are grouped, and activating one lists its events and their calls; a compaction's **Compaction details** selects its summary. A dashed line before a compaction marker shows the calls a background compaction ran over, from where it started to where it was applied. The exact figures for the hovered or pinned call appear under the chart and stay in place as the River pans.

## Composition

**Composition** is a separate tab. It starts in **Cumulative** scope, which adds each item's estimate once for every call it was present in, up to the pinned call or across the whole session when nothing is pinned. That measures how much each item was sent, in estimated token-turns, not provider usage or cost. **At call** shows the estimates at one call.

The treemap's areas and shares use the estimates available in that scope. When coverage is missing or partial, Composition shows a notice above the totals or in the **About these totals** popover beside them. Items too small to draw, with zero estimates or with no estimate are still listed in the ranked **List**. Provider prompt counts, known request framing and reconciliation details are shown only in **At call** scope, under **Compare with provider usage**.

## Context lifespans

The lifespans list shows every item across the whole session, on a call axis that does not change with the River's zoom, with compaction boundaries marked. Search matches item labels and the first 120 characters of their previews. You can filter by item type, limit the list to items present at the pinned call, and sort by token-turn exposure, size, first appearance or lifetime. Size uses one shared token-estimate profile, the one with the most estimates; items without an estimate sort last. With no filters, the heading shows the total item count; with filters, it shows how many of them match. The list shows 50 items at a time; **Show 50 more** adds the next 50.

Click a point on an item's segment to select the item and pin the nearest call within that segment. Clicking an item's label, or pressing Enter or Space on it, selects the item and keeps the current pin. Items that were in no call's context, such as a summary written at the very end of a session, can still be selected. None of these switch views or move the River.

Versions of an item share one row, with a mark at each change; clicking a segment selects that version.

## The inspector

On wide screens the River and the lifespans list share the main column, and the call and item inspector appears beside them only while a call or item is selected. Key values and actions stay visible; usage breakdowns, token diagnostics, profiles and identifiers are in disclosures, which stay open or closed as you left them for the rest of the session. **Copy** buttons say when an ID has been copied.

For recognised turns in Pi, Codex, Claude Code, the Copilot app and CLI, VS Code Copilot Chat and OpenCode, the **Turn** section below the pinned call’s metrics shows the user prompt, recorded call counts and the pinned call’s position in the turn. When a starting message is available, select the prompt to open it in the item inspector, where **Show more** expands its preview. In sessions from Copilot app and CLI or VS Code Copilot Chat, the Turn section shows up to 640 characters of the typed prompt without text the agent added. Select **Show more** to see the rest of the preview when it spans more than three lines. For turns without typed text, the section still shows up to two lines from the stored message after the prompt. **Elapsed** includes tool work. Highwater estimates elapsed time, marked **About**, from the user message to the final assistant reply for Pi and for Claude Code branches without turn duration markers. These include sessions run through the Agent SDK, as in bb. Pi shows a turn as **Completed**, **Failed** or **Interrupted** when the final non-compaction call stopped normally, failed or was aborted, respectively. For Claude Code, a normal final reply gives **Completed** and an API error gives **Failed**, whether the elapsed time comes from a marker or is estimated. When Codex does not record a duration, Highwater estimates it from the matching start and end events. An estimate is omitted if a timestamp is missing or the time difference is invalid. The last turn can also appear with **In progress or no end recorded**. Its elapsed time is marked **≥** and stops at the latest recorded activity the reader can use, not the current time. The call position says **so far**. This does not mean the agent is still running: it may have stopped without an end record. Calls outside a recognised turn have no Turn section. Turns started by bb messages in the Copilot app and CLI and in VS Code Copilot Chat can appear here, but the report does not count them as user turns.

The Copilot app and CLI match calls to requests by interaction ID. Elapsed time ends at a final reply with no continuing tool work, or at a cancellation that Highwater can link to the request. Queued requests are timed from their first call, not from when they were queued. If an earlier request has no clear end, Highwater shows no status or elapsed time.

In legacy OpenCode sessions, Highwater uses each assistant call's link to its parent prompt. A turn can span automatic compaction and its generated continuation. A normal stop with tool calls does not end the turn. Highwater estimates elapsed time and shows **Failed** for a terminal error or **Interrupted** for an explicit abort. Earlier turns without a recognised end are hidden, and the last turn can show **In progress or no end recorded**. In OpenCode sessions stored in the newer layout, Highwater uses the order OpenCode stored the calls to estimate which belong to each prompt. A prompt can contain text, attachments or agent mentions; injected context does not start a turn. When OpenCode records that it finished, failed or was interrupted, Highwater closes the current turn. If there was no assistant call, no turn is shown, and calls before the next prompt stay outside any turn. Manual compaction stays outside the turn. If automatic compaction follows the final reply and OpenCode records no further outcome before the next prompt, Highwater hides an earlier turn or shows **In progress or no end recorded** for the last one. The Turn section shows **Call entries** when some model calls are recorded together and the exact count is unavailable.

Open **Whole turn** below the turn's figures to see cost, input at the first and last calls (which can fall after a compaction), output tokens and failed tool calls when any failed. It starts closed. Cost shows a note when calls lack a price. Unknown input, output or cost has an explanation rather than a zero. If both input figures are missing, Input shows **Unknown** once. If only one is recorded, it shows that figure with a note naming the call. Usage coverage follows the session summary's wording; a turn with no recorded usage says so directly. These figures use only the turn's calls, not the whole session. For an unfinished turn the disclosure is labelled **So far** and covers the calls recorded so far.

The item inspector shows "version N of M" for a versioned item and lists every version with its calls and tokens. For each new system prompt version, it says what changed at that call: tools added, tool definitions changed or tools removed, or otherwise that the prompt text changed.

**View details** scrolls to the selected item's summary in the inspector and focuses it, or focuses the inspector's prompt when nothing is selected. Hovering and selecting never open or scroll the inspector by themselves.

## View links

**Copy view link** copies a link to what you are looking at. The link records:

- the session, as a short reference such as `pi-a83f9c2d71b4` (the agent and a hash of the native session ID);
- the River or Composition view, and the River's display mode (`display=items` or `display=itemTypes`);
- the Composition scope;
- the approximate visible call range;
- the pinned call and the selected item.

Reloading the page, or going Back or Forward, restores the view. If something in a link no longer exists, Highwater says so instead of selecting something else, and it refuses a session reference that matches more than one session.

Panning and zooming update the current history entry; other navigation can add entries. A link carries opaque identifiers, not session content or local paths, and does not give anyone access to the session. A display mode in the link overrides your saved one; without one, your saved preference applies (Items by default). Opening a link does not change your saved preferences. If the browser blocks the clipboard, the link appears in a field you can copy by hand. Copied links leave out URL credentials and unused query parameters.

## Escape and preferences

Escape closes the innermost open thing first: a disclosure or popover, then a Cache & cost event breakdown, then the **Cache & cost** track (focus returns to its toggle). After that, each press clears the selected item, then the pinned call, then returns to Fit all. **Clear selection** clears the item and the pin at once.

Your River and Cache & cost choices are remembered across sessions and reloads, in one small entry in the browser's local storage that holds only settings, never session names, content or selections. To go back to the River's defaults, choose **Session scale** and **Items**. If the browser blocks storage, everything still works for the current visit.
