# Highwater user guide

How to open sessions and read the Context River, Composition and lifespans views. See the [glossary](glossary.md) for terms and [data semantics](data-semantics.md) for how Highwater calculates its figures.

## Getting started

1. Run `highwater serve` and open the URL it prints.
2. Click the **Session** button to open the session table. Choose a recent session. If the table is empty, check the locations shown in the viewer against the [source options](../README.md#options).
3. In the [session summary](#the-session-summary), read **Model calls** and **Peak context**. They tell you how many requests the session made and the largest context Highwater estimated for any one call.
4. In the [Context River](#the-context-river), choose **Item types** and move the pointer along the chart. Calls run left to right. Hover over a band to see its item type and estimated tokens. Type a call number between **Previous call** and **Next call** and press Enter to pin that call. Its input and cost appear in the inspector when available.

By default, Highwater keeps a local copy of your typed prompts for search. See [Figures cache and prompt search](#figures-cache-and-prompt-search) for where it stores them and how to turn this off.

## Opening a session

The **Session** button shows the open session’s title, project and last-changed time. Click it to open the session table, or type while it has focus to start searching. Column headings sort the table. Press Down in search to move to the first row, or Up from the first row to return to search. Use ↑/↓, Home and End to move between rows, and Enter or a click to open a session. Typing on a row returns to search. Escape closes the table without changing the River’s selection.

The table contains the **Agent** menu, **Child sessions** checkbox, search, project, model, changed-time and cost filters. Search words can match different fields, including the directory, first prompt, models and session ID. Filters never switch the open session; a note explains when it is hidden. The button counts active filters, including the agent but not child sessions. **Clear filters** resets all filters except **Child sessions**. Only the sort order and **Child sessions** setting are remembered between visits. Search, agent, project, model, changed-time and cost filters start at their defaults. Startup still opens the view link’s session, or otherwise the most recently changed session.

With a server that supports prompt search and has it enabled, the picker also searches across the prompts you typed in each session. A matching row shows a short excerpt with the matching words highlighted below the session title and details. **Prompts indexed** shows how much of the catalogue has been indexed so far.

With child sessions hidden, a parent row adds the costs and call figures from all its descendants and shows how many child sessions it includes. The session header always covers only the open session. Tick **Child sessions** to see each session's own figures in the table.

The session table uses the same [cost](#the-session-summary) as the summary for each session. The [source pages](data-semantics.md#sources) explain which calls each agent records and which Highwater counts.

The row explains **Partial** figures: some calls could not be priced or some sessions have no figures yet. **Pending** means figures are still being read. **Unknown** or **Unavailable** means no value was found after checking. The picker shows how many sessions have been checked. All dollar amounts in Highwater are in US dollars (USD). Session costs are shown to the nearest cent, and call costs show up to four decimal places. Small positive amounts are shown as `<$0.01` or `<$0.0001` rather than zero. Highwater reads uncached sessions in order of most recent change.

**Cost**, **Model**, **Calls** and **Peak recorded input** appear after Highwater reads a session or finds its figures in the cache. **Calls** matches **Model calls** in the session summary. **Model** is the model with the most calls, followed by "+1", "+2" and so on when the session used others. Hover over it to see every model and its number of calls. Sorting by **Model** orders sessions by that main model, then by their number of calls. The **Model** filter keeps sessions that used the chosen model for any call.

**Peak recorded input** is the largest complete input count that any one call recorded. It is not **Peak context**, which Highwater estimates from the items it can see. See [the glossary](glossary.md) for the difference.

While a session file is still being written, the table shows figures from the latest complete read when available. Highwater updates them once the file has not changed for 2 seconds.

**Duration** is the time between the recorded session start and the latest recorded activity. It shows **Pending** while Highwater reads figures if there is no recorded activity time yet. It shows **Unknown** if either time is still missing after the read. It does not use the file's last change time.

The table shows fewer columns when the picker has less room. The count on the session button includes an active search. The **Filters (n)** button counts only the active filters. Neither count includes the **Child sessions** display preference.

| Picker width | What changes |
| --- | --- |
| 1,150 pixels or less | **Agent**, **Duration** and **Peak recorded input** are hidden. |
| 820 pixels or less | **Calls** is hidden, and the project moves under the title. |
| 650 pixels or less | Use **Filters (n)** to open the filter controls. |
| 510 pixels or less | The title uses the full row width, with the last-changed time and cost underneath. Use **Sort by** and the direction button to sort. |

The **Project** column shows each session's Git branch under the project name, which tells apart sessions in different worktrees of the same repository. When the Project column is hidden, the branch follows the project name under the title. Search matches every branch a session recorded, while the **Project** filter still groups sessions by project name. If a session used several branches, the last one is shown and its tooltip lists them all. If the agent did not record a branch, Highwater does not look up the branch currently checked out.

When the list mixes agents, each entry names the agent that recorded it.

**Child sessions.** A child session has its own context. See [Agent-specific session details](#agent-specific-session-details) for which agents show child sessions. The table leaves child sessions out unless **Child sessions** is ticked; then each one is indented under its parent when sorted by last changed, and a search that matches a child session also shows the sessions above it. A child session whose parent is not listed is shown at the top level.

Under the session summary, a session lists its child sessions and a child session links to its parent. That link opens the parent with the tool call that started the child selected. In the parent, the item details of that tool call's result link to the child session. The chart’s figures cover only the open session; the table combines descendant costs when child sessions are hidden.

A Codex fork shows a **Forked from** link under its session summary when the source session is available. If an intermediate session made no calls, the link opens the nearest earlier session that has a chart.

Going back to a session you viewed recently shows the analysis the browser kept, then checks with the server in the background whether it has changed. If that check fails, the kept view stays and a warning appears.

## In bb

The optional [bb plugin](../integrations/bb/README.md) shows the current Pi, Claude Code or Codex thread. Select **Context** above the composer or in the thread context card, or choose **+ → Context** in the right panel. The summary above the composer shows a coloured bar of the latest call's input by item type and bb's current context usage as a percentage. Hover over it to see each item type's share. The card row shows the bar and the context usage in tokens. Its tooltip also shows the usage percentage, model calls and compactions. The tab contains the summary, River, Composition, inspector and lifespans described below.

The plugin first checks for a Highwater executable on the agent machine’s PATH that is the pinned version or newer. If it cannot use that executable, it downloads a pinned, checksum-verified release and caches it for offline use. The **Highwater binary** plugin setting can select an existing executable instead. Download or startup errors show a message and Retry. The view follows bb's theme, updates from thread events and pauses analysis requests while hidden.

A **Latest call** panel above the chart shows the newest call's input and its change since the previous call, its cost, the items it added or dropped (largest first, with estimated tokens and a total for each), the tools invoked after it and the largest items in its context. Choose **Details** to open the model call inspector, then **Back to latest call** to return without changing the selection.

While **Follow latest** is on, each new call becomes the pinned call, and the River shows the most recent calls that fit at about 4 pixels per call (the whole session when it fits); **Fit all** shows the whole session. The tab starts with the **Visible calls** scale, so recent calls fill the chart's height; choose **Session scale** to compare with the whole session, and the tab remembers your choice. The tab uses smaller text and controls than the standalone viewer, to match bb.

If you pan or zoom until the newest call marker is out of view, **Follow latest** turns off. Your pin and selected item stay the same, and new calls leave the River where you put it. Bringing the marker back into view does not resume following. **Fit all** and resizing the panel leave **Follow latest** unchanged.

Pinning another call stops following, and the panel then shows the pinned call. While following, Escape and the wide view’s **Clear selection** clear only a selected item. The newest call stays pinned. Closing the pinned call stops following. Select **Follow latest** to resume. **Follow latest** is highlighted while it is on, with a green dot when the view is up to date and an amber dot while it updates. Selecting it again stops following without changing the pinned call. When you edit a message or clear the thread's context, the plugin looks up the session for that thread again.

Analyses include session previews and travel through the bb server to your client. The download service receives no session content. Standalone theme controls and view links do not apply to the embedded tab. The [plugin README](../integrations/bb/README.md) describes platform validation and remote-access limitations. It also lists the limits on analysis size, the size of each piece sent through bb and how long a transfer stays open.

## Theme

Use the three icons at the top right to choose the appearance: the sun for Light, the moon for Dark and the half-filled circle for Auto. Auto is the default and follows changes to your operating system appearance. Dark and Light stay selected regardless of the system setting.

Your choice is saved in this browser for future visits. It does not change the session, selected item, pinned call or chart position, and is not included in shared view links. If the browser blocks local storage, the choice still works for the current visit.

## Narrow windows

When the view is 760 pixels wide or less, the session summary shows model calls, average calls per user turn, peak context and cost in a compact row that can wrap, and the Latest call panel in bb shows its lists one above the other. At 540 pixels or less (510 pixels in bb, whose controls are smaller), such as in a narrow bb side panel or on a phone, zoom controls and **Fit all** are under **Zoom**. The call field stays on the toolbar between the previous and next call buttons. The vertical scale and display controls wrap above the chart when they need more room. Wider views show the navigation controls on one row and the vertical scale and display controls on another.

In a single column (viewer width up to 1050 pixels), the River and Composition header shows **View call ↓** for a pinned call and **View item ↓** for a selected item. Each button scrolls to its detail heading and moves keyboard focus there without changing the selection or **Follow latest**. In two columns, **Clear selection** replaces these buttons.

When the River panel is narrow, chart help becomes **?**, **Copy view link** becomes **Copy link**, and **Clear selection**, if present, becomes **Clear**. Composition opens in **List**, which shows every item, unless you choose **Treemap**. Context lifespans shows each item's label on its own line, up to two lines, above its bar, and its search, item type, sort and scope controls are under **Filter and sort**, which shows how many filters are active. Escape or a click elsewhere closes these menus.

## The session summary

The summary shows total model calls, average calls per user turn, peak context and cost. The average counts only calls in user-started turns. In a child session, the parent agent's instructions can count as a user prompt.

**Cost (USD)** combines recorded costs and estimates. If the entire amount comes from API estimates, including subscription usage, the label is **Estimated cost (USD)**. Mixed sessions show separate per-token and subscription amounts below the total. Highwater also counts calls without a price and failed attempts. Select **About session cost** for an explanation and any [price sources](data-semantics.md#cost-assessment) used.

**Estimates: good / partial / rough** rates the River's token estimates by how closely they match the input the provider reported: within 2% on the median is good, within 10% partial. When nothing can be compared, it rates them by how the tokens were counted. Its note explains the rating and lists what the agent does not record.

In **Session details**, two sections appear above the table. **Usage breakdown** shows token usage and cache-read share. **Session metadata** includes the number of compactions.

**Cache-read share** shows how much of the input came from the cache. Highwater adds up reads and input over the same calls, so larger inputs contribute more. **Partial** means some calls were left out. Open the information popover for the counts, which exclude failed placeholders. **0%** means zero recorded reads over positive input. **Unknown** means Highwater could not calculate a share.

The session share can differ from the **Cache** view in **Cache & cost**. For example, Copilot calls with recorded reads can count even without a recognised API. VS Code needs matched traces. A missing read counter in Codex or Copilot does not count as zero in the summary, even if the individual call shows zero.

The **Per user turn** heading shows the total number of user-started turns. The table shows the average, median, P90 and maximum for model calls, cost and elapsed time. Select a value in **Max** to pin the first model call of that turn. If turns tie before rounding, the viewer selects the earliest one. At least 90% of the sampled turns are at or below P90. Use the information buttons beside cost and elapsed time to see how many turns contributed to each row. The elapsed time button also shows how many durations were estimated. Cost uses fully priced turns and the low end of price ranges. Subscription API equivalents are not charges. Elapsed time includes tool work and uses completed turns with known times, including estimates. Older analyses may not have these statistics.

Expand **Diagnostics** for usage and estimate coverage, token-turns, reconciliation, tokeniser methods and profiles. If the agent recorded a cost, Diagnostics also shows that total (including $0) and notes any gaps in coverage.

## The Context River

Each band is a context item, drawn at its estimated size at every model call it was present for. Calls run left to right. In **Items** view, Highwater chooses a colour that no neighbouring band uses at any call whenever one of the ten colours is free. It favours colours that look distinct in both themes. Appending new items to the stack keeps existing colours, and an item that takes the place of an earlier one keeps that item's colour and place in the stack: a new version (see **Versions**), the Unrecorded request context measured again after a compaction or a change of model, and an attachment Claude Code sends again after a compaction.

**Moving around.** Moving the pointer over the chart moves a crosshair to the nearest call. The toolbar shows the visible call range and has **Previous call** and **Next call** buttons, a **Call number** field, zoom controls and **Fit all**. Drag across an area to zoom to it, scroll sideways or Shift-drag to pan, and pinch or use a modifier key with the scroll wheel to zoom.

- **← / →** step between calls, and so do **h / l** while the River has focus. Text fields, IME input, modifier shortcuts and tab lists keep their own keys, and Composition does not react to these shortcuts.
- Stepping keeps the selected item, even when it is not present at the new call, and keeps the zoom. It moves the view only when the new call is near or past the edge. With no pinned call, the Fit all view steps forward from the first call; a zoomed or scrolled view steps from the call nearest its centre.
- Pressing Enter in **Call number** pins the call you type, keeps the selected item and zoom (including Fit all), and moves the call into view when needed. Escape in the field cancels the entry without clearing the pin or item.

**Scale and display.** Under the toolbar, **Vertical scale** and **Display** are always shown. **Session scale**, the default, keeps band heights comparable across the whole session. **Visible calls** scales to the calls in view, including points interpolated at the edges, so heights change as you pan or zoom; read the axis before comparing heights. **Display** switches between **Items** and **Item types**. **Item types** is the default unless you have saved a different preference or opened a view link that specifies a display. When token counts are not available for a session, the axis says it is showing placeholder sizes, not tokens.

**Selecting.** Click empty chart space or a call label to pin that call's details; the selected item stays selected. In **Items** view, click a band to select its item and pin the call under the pointer. Focus a band and press Enter or Space to select its item and pin its first appearance instead. **Go to first appearance** in the item details pins the first call that included the item, which is not necessarily the call that created it. Selecting never pans or zooms. Only the selected band is outlined; other bands keep their normal opacity. Hovering a band shows a preview of the item.

In the context item’s **Content preview**, select **Show more** to load up to 8 KiB of its recorded text. For longer items, **Load more** adds the next page. Each request reads the selected item from the saved session. Content missing from the session stays unavailable.

**Reported input.** Where the provider recorded each call's input, a dashed **Reported input** line shows it, and hatched **Unreconciled input** fills the gap between the stacked estimates and that line. Both appear in either display mode and either scale. The line breaks where a call has no comparable figure, and at each compaction. Estimates above the reported input are never shrunk to fit. The gap is an approximate difference, not missing items, and it does not change item counts, lifetimes, token-turns, Composition or costs.

**Versions.** A request carries one system prompt and one definition per tool, so when a new one replaces the previous one, Highwater shows them as versions of one item. Versions share a colour and a place in the stack, and each version's band runs into the next. A contrasting mark shows where the system prompt changes; tool definitions are too thin to mark.

**Turns.** Use **Previous turn** and **Next turn**, Shift+← / Shift+→ or H / L to move between recognised turns. Use **First call** and **Latest call** to pin the endpoints of the session instead. Previous turn pins the current turn’s first call, or the previous turn’s first call when already at the start. Next turn pins the next turn’s first call. With no pin, navigation uses the visible centre; at Fit all, Next turn starts at the first turn. Calls outside recognised turns are skipped, and sessions without turns hide the buttons. Ticks on the call axis mark the first call of each turn; hover for the prompt. While any two ticks in view are too close together, only the pinned call’s turn keeps its tick; zoom in to show the rest. A band under the call axis and faint lines through the River mark the pinned call’s turn.

**Compaction.** In **Items** view, faint colour-blended flows join the items a compaction removed to the summary's band, and retained items carry on unchanged. The flows show that the summary took the place of those items. They do not show how much of an item's content the summary kept, or how many of the summary's tokens came from each item.

Hovering or selecting a removed item highlights its flow, and selecting the summary lightly highlights all of its incoming flows. If the compaction's own call comes just before the summary, the marker sits on that call. Otherwise, the marker sits between the calls on either side of the compaction. Pi's compaction call contains only the compaction's input, which is not recorded: the removed items flow into that call's band, it flows into the summary, and the retained items flow across it. **Item types** view does not draw flows. A summary that no call reads has no band, but its compaction still has an event marker.

**Lineage.** In item details, select a **Predecessors** or **Successors** link to inspect that item. A compaction summary lists its predecessors under **Replaced items**. Lists of four or more links show the count first. Expand the list to see every link.

**Compaction details.** Selecting a compaction's summary shows, under **Compaction**, how the agent decided what to keep, in one sentence with the numbers filled in, for example "Copilot app and CLI kept the last 6 messages from when the compaction started, and the 4 messages added while it ran." Below it, you can see whether compaction started automatically or at the user's request, any focus the user gave it, when it was applied, which items it removed and kept, the agent's own message and token counts, and the compaction's own call. For background compactions, you can also see when they started and how long they took, where recorded.

The compaction's own call is the one that wrote the summary: where the agent records it, it is a call of its own just before the compaction, priced and counted in the session's cost, with **Inspect the compaction's call** to open it. An agent that records less shows fewer rows; the source pages list what each records.

**Item types.** This view draws one band per item type, with fixed colours shared with its legend: user messages blue, tool results gold, assistant messages teal, compaction summaries lavender, and distinct colours for the rest. The colours identify item types, not cache status. Items view, Composition and Context lifespans give each item the same colour. Hovering an item type's band shows its tokens at that call and how many items it has. Clicking the band, or pressing Enter on it, opens a breakdown of its items beside it without scrolling the page. Scrolling the page or the chart closes the breakdown, though its own item list can scroll, and Escape or **Close** returns focus to the band.

## Cache & cost

The **▸ Cache & cost** disclosure under the River starts closed. Open it to choose **Cache** or **Cost**, and for Cache, **Tokens** or **Share (%)**. Closing it keeps your last choices for next time.

If the agent did not report cache reads, the River shows no input split for that call. It does not treat missing reads as zero or compare cache-read shares across the gap.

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

**Cache-read share** shows how much of the pinned call’s full prompt came from cache, followed by read tokens / prompt tokens. **Unknown** means Highwater cannot measure the share. After a significant drop, select the previous call number to pin that call. Open **Usage, cache and cost** for the calculation and comparison method.

On wide screens the River and the lifespans list share the main column, and the call and item inspector appears beside them only while a call or item is selected. Key values and actions stay visible; usage breakdowns, token diagnostics, profiles and identifiers are in disclosures, which stay open or closed as you left them for the rest of the session. **Copy** buttons say when an ID has been copied.

For recognised turns in Pi, Codex, Claude Code, the Copilot app and CLI, VS Code Copilot Chat and OpenCode, the **Turn** section below the pinned call’s metrics shows the user prompt, recorded call counts and the pinned call’s position in the turn. When a starting message is available, select the prompt to open it in the item inspector, where **Show more** expands its preview. In sessions from Copilot app and CLI or VS Code Copilot Chat, the Turn section shows up to 640 characters of the typed prompt without text the agent added. Select **Show more** to see the rest of the preview when it spans more than three lines. For turns without typed text, the section still shows up to two lines from the stored message after the prompt.

**Elapsed** includes tool work. Highwater estimates elapsed time, marked **About**, from the user message to the final assistant reply for Pi and for Claude Code branches without turn duration markers. These include sessions run through the Agent SDK, as in bb. Pi shows a turn as **Completed**, **Failed** or **Interrupted** when the final non-compaction call stopped normally, failed or was aborted, respectively. For Claude Code, a normal final reply gives **Completed** and an API error gives **Failed**, whether the elapsed time comes from a marker or is estimated. When Codex does not record a duration, Highwater estimates it from the matching start and end events. An estimate is omitted if a timestamp is missing or the time difference is invalid.

The last turn can also appear with **In progress or no end recorded**. Its elapsed time is marked **≥** and stops at the latest recorded activity the reader can use, not the current time. The call position says **so far**. This does not mean the agent is still running: it may have stopped without an end record. Calls outside a recognised turn have no Turn section. Turns started by bb messages in the Copilot app and CLI and in VS Code Copilot Chat can appear here, but the report does not count them as user turns.

The Copilot app and CLI match calls to requests by interaction ID. Elapsed time ends at a final reply with no continuing tool work, or at a cancellation that Highwater can link to the request. Queued requests are timed from their first call, not from when they were queued. If an earlier request has no clear end, Highwater shows no status or elapsed time.

In legacy OpenCode sessions, Highwater uses each assistant call's link to its parent prompt. A turn can span automatic compaction and its generated continuation. A normal stop with tool calls does not end the turn. Highwater estimates elapsed time and shows **Failed** for a terminal error or **Interrupted** for an explicit abort. Earlier turns without a recognised end are hidden, and the last turn can show **In progress or no end recorded**.

In OpenCode sessions stored in the newer layout, Highwater uses the order OpenCode stored the calls to estimate which belong to each prompt. A prompt can contain text, attachments or agent mentions; injected context does not start a turn. When OpenCode records that it finished, failed or was interrupted, Highwater closes the current turn. If there was no assistant call, no turn is shown, and calls before the next prompt stay outside any turn. Manual compaction stays outside the turn. If automatic compaction follows the final reply and OpenCode records no further outcome before the next prompt, Highwater hides an earlier turn or shows **In progress or no end recorded** for the last one. The Turn section shows **Call entries** when some model calls are recorded together and the exact count is unavailable.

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

You can keep using existing view links in 1.x. Reloading the page or going Back or Forward restores the view. If the session is available but a linked call, item or range is missing, Highwater shows a notice and ignores only the unavailable settings.

If the session itself is unavailable, Highwater shows a notice. When you open the link in a new tab or reload the page, Highwater selects the first listed session, if any. When you go Back or Forward, it keeps the current selection. In either case it shows the selected session's default view rather than applying another session's settings. Highwater refuses a reference that matches more than one session.

Panning and zooming update the current history entry; other navigation can add entries. A link carries opaque identifiers, not session content or local paths, and does not give anyone access to the session. A display mode in the link overrides your saved one; without one, your saved preference applies (**Item types** by default). Opening a link does not change your saved preferences. If the browser blocks the clipboard, the link appears in a field you can copy by hand. Copied links leave out URL credentials and unused query parameters.

## Escape and preferences

Escape closes the innermost open thing first: a disclosure or popover, then a Cache & cost event breakdown, then the **Cache & cost** track (focus returns to its toggle). After that, each press clears the selected item, then the pinned call, then returns to Fit all. Use **×** on either detail panel to close just that panel. In the wide view, **Clear selection** clears the item and the pin at once. In bb, Escape and **Clear selection** leave the latest call pinned while **Follow latest** is on.

Your River and Cache & cost choices are remembered across sessions and reloads, in one small entry in the browser's local storage that holds only settings, never session names, content or selections. To go back to the River's defaults, choose **Session scale** and **Item types**. If the browser blocks storage, everything still works for the current visit.

## Reference

### Figures cache and prompt search

By default, Highwater keeps a SQLite cache of session figures and the text of the prompts you typed, so the viewer can search them. It also stores session references and file fingerprints. Nothing leaves your machine when you use the standalone viewer. The server listens only on `127.0.0.1` and accepts only its own local host and port in the `Host` header and, when present, the `Origin` header. Highwater does not change the original session logs.

Highwater keeps one file, `sessions-<hash>.db`, for each set of session locations. The default folder is `~/Library/Caches/highwater` on macOS, `%LOCALAPPDATA%\highwater` on Windows, and `$XDG_CACHE_HOME/highwater` on Linux (`~/.cache/highwater` if `XDG_CACHE_HOME` is unset or not an absolute path). Use `--session-cache <path>` or `HIGHWATER_SESSION_CACHE` to choose a different file. OpenCode figures are computed on each start.

- Use `--no-prompt-search` or `HIGHWATER_NO_PROMPT_SEARCH=1` to stop storing and searching typed prompts. Catalogue search can still match the first prompt shown in the session table. If prompt search is off in the Highwater server that writes to the cache, that server deletes the stored prompts.
- Use `--no-session-figures` or `HIGHWATER_NO_SESSION_FIGURES=1` to turn off prompt search and leave the cache unopened. The picker hides **Cost**, **Model**, **Calls**, **Peak recorded input** and **Duration**, as well as the cost and model filters. You can still open and analyse sessions.
- Use `--no-session-cache` or `HIGHWATER_NO_SESSION_CACHE=1` to avoid writing a cache file without turning search off. Highwater computes figures again on each start and keeps the prompt index in memory if search is enabled. It also tries to keep the index in memory if it cannot use the disk cache.

To remove copies already stored, turn off prompt search for future starts, then stop all Highwater servers using the cache. Delete the cache database and any files with the same name plus `.lock`, `.lock.readers`, `-wal`, `-shm` or `-journal`. If you used more than one set of session locations or chose a custom cache path, check those caches too. The cache is rebuilt as needed when Highwater starts with caching enabled.

The [prompt search API](data-semantics.md#prompt-search-api) searches the typed prompts Highwater can recover. This includes queued prompts and slash commands when the agent records them. It excludes assistant replies, tool results, inherited prompts, tasks written by a parent agent and messages marked as bb or agent traffic. Some tasks sent between bb threads are recorded as ordinary prompts and can appear in search. Prompt search can miss a final unanswered message or a rewound branch if Highwater's reader leaves those records out.

### Agent-specific session details

Claude Code, Codex and Copilot app and CLI record Git branches. Pi, OpenCode and VS Code Copilot Chat do not.

Highwater labels OpenCode child sessions, Claude Code subagents, and Codex guardian reviews and spawned subagents as **child session**. Claude Code and Codex also show the subagent type when recorded.

OpenCode sessions can appear before their first prompts. Highwater reads those prompts in the background and adds them to the table a few seconds later if it finds them. If you edit or revert a first prompt in OpenCode, the table keeps the previous text until you restart Highwater. Deleting the session or replacing its database clears the remembered prompt.

Prompt search skips OpenCode child sessions and excludes OpenCode's injected skill text, working directory changes and shell execution records. See the [OpenCode source page](sources/opencode.md) and the [other source pages](data-semantics.md#sources) for what each agent records and what Highwater can read.
