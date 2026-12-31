# Highwater user guide

- [Getting started](#getting-started) · [Opening a session](#opening-a-session) · [Dates and chart](#dates-and-chart) · [In bb](#in-bb)
- [The session summary](#the-session-summary) · [The Context River](#the-context-river) · [The inspector](#the-inspector) · [Cache & cost](#cache--cost) · [Compaction](#compaction)
- [Composition](#composition) · [Context lifespans](#context-lifespans) · [View links](#view-links) · [Keyboard controls](#keyboard-controls) · [Escape and preferences](#escape-and-preferences)
- [Startup options](#startup-options) · [Project grouping](#project-grouping) · [Figures cache and prompt search](#figures-cache-and-prompt-search) · [Troubleshooting](#troubleshooting) · [Viewer reference](viewer-reference.md) · [Glossary](glossary.md)

## Getting started

Use the Context River to see which items took up the most space in a model call.

### Open Highwater

**The standalone viewer saves your typed prompts locally by default.** Add `--no-prompt-search` to turn off prompt storage and search, or `--no-session-cache` to keep the search index in memory only. See [how to delete stored prompts](#delete-stored-prompts).

After [installing Highwater](../README.md#install), run `highwater serve` and open the URL it prints. The standalone viewer reads your agent's session files without changing them or sending their contents off your machine.

If you use [the bb plugin](#in-bb), open **Context** in your thread and skip to [Read the session totals](#read-the-session-totals). The plugin sends analyses, including session content, through your bb server to your client.

### Find a session on Home

Scroll below the chart to **Sessions**. In **Search sessions and prompts**, type a word from a prompt, such as `elevation`. Check the project and agent under the title. If you can't find the session, [check the dates and filters](#opening-a-session).

![Home shows daily costs and a project breakdown above the session list. The first row is a Claude Code session in Trailbook.](images/home.png)

_The breakdown shows $187.02 across 88 Trailbook sessions. The first session in the list, **Import GPX tracks and elevation profiles**, accounts for $22.09 of that total._

Select the title to open the whole session, even if you filtered Home to a single day.

### Read the session totals

- **Model calls** gives the number of requests to the model. Claude Code made 314 calls in the Trailbook session. One prompt can lead to many calls as the agent runs tools and sends the results back.
- **Peak context** is the largest input Highwater estimated for any one call, about 380,600 tokens here. Home's **Peak input** (about 381,800 tokens) uses the largest complete input count the provider reported for a matching call.

### Find the largest band

The **Context River** starts in **Item types** unless you've changed the display. Each band groups one kind of input. Calls run left to right. Find the tallest point in the stack, then look for the thickest band there. Measure from the band's lower edge to its upper edge.

![Trailbook's River peaks near call 183. A gold band occupies most of the stack before a sharp drop marked C.](images/context-river.png)

_Tool results (gold) account for most of the growth on both sides of the [compaction](#compaction) marker **C**. At that point, the agent replaced earlier context with a shorter summary._

Hover over the largest band for its estimated token count. Click the band near the peak to see how many items of that type the call included. The breakdown lists up to 12. Choose **Show items here** to switch to **Items**. Each band now represents one item, so its colour no longer tells you its type.

### Pin a call and inspect its input

Hover over a thick band to identify the item. Click to select it and pin the call under the pointer. The call stays in the inspector when you move the pointer away. To change calls without losing the selection, type a number in **Call** and press Enter.

The next example shows calls 5–16 of a 19-call Pi session.

![The white line at call 12 crosses the outlined purple band for ridge.gpx. The inspector shows the pinned call above the selected tool result.](images/pinned-call.png)

_The provider reported about 22,600 input tokens for call 12. Highwater estimates the `ridge.gpx` result at 3,200 tokens._

Check **Model call → Input** for the whole request. **Unknown** means the log lacks a usable input count. **Context item → Lifetime** shows how often the model received the item. Open **Content preview** to read any saved text. In a narrow window, use **View call ↓** or **View item ↓** to reach these panels.

## Home

### Opening a session

Under **Sessions**, **Active in selection** lists sessions with matching calls, most recently changed first by default. To find an older session or one without calls:

1. Clear any model and provider filters, then switch to **Catalogue · all dates**. The figures still cover only matching calls.
2. Check project, agent, **Changed** and **Cost**. Use **Clear all filters** to remove those restrictions and the search text.
3. Search for a title, project, folder, branch, session ID or words from a prompt. Search includes typed prompts anywhere in the session, even outside the date range. It doesn't search tool results or assistant replies.

Under **Sessions**, search, **Changed** and **Cost** affect only the list. **Over $5** applies to each session's matching calls before Highwater adds any child costs. Select a column heading to sort, or use **Sort by** on narrow screens.

**Last changed** refers to the session, not its last matching call. **Duration** runs from the start to the last recorded activity. **Calls** counts matching requests. The model shown had the most matching calls; **+1** means one other model. See [session titles and identifiers](viewer-reference.md#session-titles-and-identifiers).

**Back** restores your search, sort order, expanded rows and scroll position. If you filtered by project, select its name above the session to return to the filtered list. **Home** and the logo remove the project filter.

### Separate parent and child sessions

A collapsed parent row includes matching calls from its children. Expand it to see the parent's own figures, or choose **List sessions individually**. A child can belong to another project. Home counts each call once, in its own session's project, regardless of grouping.

Follow the [parent and child links](viewer-reference.md#parents-and-forks) below the session summary. Each River shows only the open session.

### Dates and chart

On your first visit, Home shows daily costs across all projects for the last 90 calendar days, including today. Dates use the server's time zone, shown beside the range.

To investigate a spike:

1. Choose **7 days**, **30 days**, **90 days**, **All** or **Custom**. Switch between **Daily**, **Weekly** and **Monthly** without changing the range. Pinch to zoom, or hold Ctrl or Command while scrolling.
2. Hover over an interval or focus it with the keyboard to see values. Select it to narrow the totals, breakdown and sessions while keeping the chart's date range. Select it again to clear it, or change the dates or chart frequency.
3. Set **Group by** to **Project**, **Agent**, **Model** or **Provider**. Select a breakdown row to filter by that group. Select it again to remove the filter.

Choose a figure to change the [chart and breakdown](viewer-reference.md#dates-groups-and-intervals):

- **Cost (USD)** and **Tokens** show bars by group. Tokens include reported input and output only for calls with both counts.
- **Cost per prompt** divides known cost by the number of prompts. Calls and prompts count on their own dates. A prompt before midnight can lead to costs the next day. With no prompts that day, the line has a gap.
- **Cache-read share** shows the proportion of measured input the provider reused from cache.

Project and agent filters affect calls and prompts. Model and provider filters affect only calls. If one model cost $6 and you sent 10 prompts across all models, that model contributed $0.60 per prompt. See the [worked example](data-semantics.md#worked-example).

### Check which calls counted

An amber warning beside **Coverage & dates** indicates missing measurements. Open it to see which ones. For one group or interval, use **Breakdown details** (labelled **Interval and group details** in the Home screenshot). Select **Show undated activity** above the list for calls or prompts without dates.

**Priced calls** includes free calls. Highwater leaves unpriced calls out of the total, so a partial cost may be too low. Check for missing times, usage or prices. If the cost is a range, the chart and ranking use the lower amount.

**Unknown** means there's no usable figure. **No activity** means no calls matched. Neither means a measured zero. See [Home statistics](data-semantics.md#home-statistics).

## The session summary

### Check the estimates and cost

Highwater estimates **Peak context** but uses the provider's counts for **Peak input** on Home. If they differ substantially, check that your [Home selection](#dates-and-chart) covers the whole session. The information button beside **Estimates** explains the [rating](data-semantics.md#estimate-quality-and-profile-comparisons) and what the agent didn't record.

**Cost (USD)** can include costs recorded by the agent and estimates. **Estimated cost (USD)** means Highwater used estimates at API rates rather than recorded costs. Neither figure necessarily reflects what you paid. Check [subtotals and excluded calls](viewer-reference.md#session-details) below the total. Select the information button for [price sources](data-semantics.md#cost-assessment).

### Find the longest or most expensive turn

A turn groups the calls that answer one prompt. **Avg calls per user turn** excludes automated turns. In a child session, Highwater may count the parent agent's instructions as a user prompt.

Open **Session details** and find **Per user turn**. Select a value in the **Max** column to pin the first call of that turn. **P90** means at least 90% of the sampled turns were at or below that value.

Use the information buttons to check how many turns contributed to cost and elapsed time. Cost includes only fully priced turns and uses the low end of ranges. Elapsed time includes tool work and covers completed turns with known or estimated durations. See [which turns count](data-semantics.md#user-turns).

## The Context River

Use [Item types](#find-the-largest-band) to spot what grew, then [Items](#pin-a-call-and-inspect-its-input) to follow a message or tool result. See [bands, colours and selection](viewer-reference.md#bands-and-selection). If the bands are too thin to select, pin a call and use [Composition](#composition) → **At call** → **List**.

### Compare calls at the same scale

Drag across a range to zoom in. Scroll sideways or Shift-drag to pan. Use **Fit all** to see the whole session. **Session scale** keeps heights comparable as you move. **Visible calls** rescales the chart to fill the available height, so check the axis before comparing peaks.

Click a call number or empty chart space to pin a call without changing the selected item. Ticks mark the first call of each recognised turn. Hover for the prompt. Zoom in to reveal hidden ticks. A diamond marks a Pi request to keep the prompt cache from expiring.

### Compare estimates with reported input

The dashed **Reported input** line breaks at compactions and where a comparable count is missing. Hatching marks **Unreconciled input**, the difference between the reported count and the stacked estimates. It doesn't identify missing items. Highwater doesn't shrink the bands if estimates exceed reported input.

For **Unrecorded request context**, Highwater estimates the size of input the agent didn't save, such as Claude Code's system prompt. The text is unavailable. If the chart labels sizes as placeholders, don't read them as token counts. See [tokenisation](data-semantics.md#tokenisation).

### Compaction

Switch to **Items** and follow the [compaction flows](viewer-reference.md#compaction-markers-and-flows) into the summary. Bands for items the agent kept continue across the boundary.

Select the summary and check **Compaction** for any recorded trigger, timing and retention rules. Choose an entry under **Replaced items** to inspect the original. **Inspect the compaction's call** opens the call that produced the summary, if recorded. Highwater includes priced compaction calls in the session cost.

If no later call received the summary, it has no band. Open **Cache & cost**, select the compaction event and choose **Compaction details**. A dashed line leading to the marker shows when a background compaction ran.

### Compare versions

When a system prompt or tool definition changes, its replacement keeps the same colour and position in **Items**. Select the band and choose a version under **Versions** to compare call ranges and token estimates. Follow **Predecessors** or **Successors** under [Lineage](viewer-reference.md#versions-and-lineage) to inspect related items.

## The inspector

### What changed since the previous call?

Open **Model call → Context changes** to see added and dropped items. Select one to inspect it without moving the pin. **Token estimates** shows estimated tokens for added, retained and dropped items. Open **Usage, cache and cost** for recorded counts and cost details.

Use **Next call** to follow a selected item. It stays selected even after it leaves context. **Go to first appearance** pins the first call that included it, not necessarily the one that produced it. **Reveal in River** locates its band.

In **Content preview**, choose **Show more**, then **Load more** for longer items. Highwater can't recover omitted text. See [inspector details and diagnostics](viewer-reference.md#inspector).

### Which prompt started this turn?

Look under **Turn** for the prompt and the call's position. Select a linked prompt to inspect the starting message. Calls outside recognised turns have no **Turn** section.

Open **Whole turn** for cost, first and last input counts, output tokens and any failed tool calls. [Notes explain missing figures](viewer-reference.md#turn-prompts-and-missing-figures). Input can fall during a turn if the agent compacted the context.

- **About** marks estimated elapsed time.
- **≥** means elapsed time runs only to the last recorded activity. **So far** covers only recorded calls. The agent may have stopped without recording an end.
- **Call entries** means the agent grouped some calls together and the exact count isn't available.

## Cache & cost

### Did the provider reuse input?

Open **Cache & cost** below the River and choose **Cache**. Compare reads, writes and fresh input in **Tokens** or **Share (%)**. Cached tokens still take up context space. When a read count is missing, Highwater leaves a gap and doesn't compare shares across it. Open **Key** to identify [usage marks and events](viewer-reference.md#cache-and-cost-events).

For the session total, open **Session details → Usage breakdown**. **Cache-read share** divides total reads by total input for the same calls. Larger inputs count more. **Partial** means some calls didn't count. **0%** means positive input with zero recorded reads. Some calls count here even without a per-call breakdown. See [cache and cost policies](data-semantics.md#cache-and-cost-policies).

### Why did a call cost more?

Switch to **Cost** and pin the call. Hollow dashed marks (**Subscription · USD**) show API-equivalent costs. Codex and Claude Code logs don't distinguish subscriptions from API keys. Shading indicates a range. Select an event marker to check for compaction or a change of model or provider.

Switch back to **Cache** to see sharp changes in cache-read share. After a significant drop, select the previous call number in the inspector to compare the two requests.

Costs and cache figures apply to calls, not individual items.

## Composition

Open [Composition](viewer-reference.md#composition-and-lifespans) beside **River** and choose how to rank items:

- **At call** ranks items by size at one call. Use **Compare with provider usage** to check estimates against reported input.
- **Cumulative** adds each item's estimates up to and including the pinned call. In the [GPX example](#pin-a-call-and-inspect-its-input), calls 8–12 each included the `ridge.gpx` result: 5 × 3,200 = 16,000 token-turns. Choose **Whole session** to unpin the call and count all 12 appearances (38,400 token-turns). This measures repeated input, not cost.

In **Treemap**, tile size reflects each item's share of the available estimates. Check **About these totals** for coverage. Use **List** for items too small to draw or without estimates. Select an item, then **View details** for the inspector or **Find in lifespans** to see when it appeared.

## Context lifespans

Expand **Context lifespans** below the chart to see the whole session, even when you've zoomed in on the River. Search covers only labels and short previews. Filter by type or pin a call and choose **Present at call**.

Sort by **Lifetime (calls present)** to find items that appeared in the most calls, or **Token-turn exposure** to find those that contributed the most tokens across calls. You can also [sort by size or first appearance](viewer-reference.md#lifespan-search-and-sorting).

Select an item's label to keep your pin, or click its bar to pin the nearest call in that segment. Versions share a row. Click a segment to select that version.

## In bb

In a Pi, Claude Code, Codex or OpenCode thread, select the **Context** summary or choose **+ → Context** in the right panel. **Latest call** shows input changes, cost, added and dropped items, tools and the largest items. Choose **Details** for the inspector.

**Follow latest** pins each new call. If you pin another call or move the newest marker out of view, the tab stops following. Choose **Follow latest** to resume; **Fit all** alone won't restart it. The tab uses bb's theme and defaults to the **Visible calls** scale.

OpenCode requires a Highwater binary with lazy OpenCode lookup. See the plugin guide for [installation](../integrations/bb/README.md#installation-and-upgrades), [refresh behaviour and downloads](../integrations/bb/README.md#refreshes-and-errors) and [remote access](../integrations/bb/README.md#server-behaviour).

## View links

In the standalone viewer, select **Copy view link**. If the browser blocks copying, copy the text from the field that appears.

- On Home, the link includes dates, interval, chart frequency, metric, grouping and project, agent, model or provider filters. It omits list searches. Rolling ranges move with the date; **Custom** dates stay fixed.
- In a session, it includes the session reference, River or Composition tab, display mode, Composition scope, approximate visible range, pin and selected item.

Links omit local paths and session content and don't grant access. If the session is missing, check the configured sources and reload. If only a call, item or range is missing, Highwater ignores that setting and shows a notice. See [view links and browser history](viewer-reference.md#view-links-and-browser-history).

## Keyboard controls

- **Home:** Press ↓ from search to focus the first title. Use ↑ or ↓ to move and Enter to open. Typing returns you to search.
- **River:** Use ← or → for adjacent calls, Shift+← or Shift+→ for turns. With the River focused, `h` and `l` step by call, `H` and `L` by turn. **Previous turn** goes to the current turn's start first. **First call** and **Latest call** jump to either end of the session.
- **Bands:** Use ↑ and ↓ to move between bands. Enter or Space opens a type breakdown in **Item types**. In **Items** it selects the item and pins its first appearance.
- **Call field:** Enter pins the call without changing zoom. Escape cancels an edit without changing the selection. Leave the field before using [River shortcuts](viewer-reference.md#move-between-calls-and-turns).

## Escape and preferences

Press Escape to close the active popover or expanded section, then any event breakdown and the **Cache & cost** track. Further presses clear the item, clear the pin and restore **Fit all**. Use **×** to close one panel or **Clear selection** to clear both. In bb, the latest call stays pinned while following.

Your browser saves Home's chart frequency, sort order and child grouping, but not searches or filters. It also saves River and **Cache & cost** settings. To reset the standalone River, select **Session scale** and **Item types**. Opening a view link doesn't overwrite your preferences.

### Theme

At the top right, choose the sun for **Light**, the moon for **Dark** or the half-filled circle for **Auto** (follow the operating system). Your browser saves this choice unless it blocks local storage.

### Narrow windows

Look under **Zoom** for **Fit all** and under **Filter and sort** for lifespan controls. **Chart help** becomes **?** and **Copy view link** becomes **Copy link**. Composition opens in **List** unless you choose **Treemap**. See [preferences and narrow windows](viewer-reference.md#preferences-and-narrow-windows).

## Reference

### Startup options

Start the viewer with `highwater` or `highwater serve`. Run `highwater serve --help` for [startup options](../README.md#options). Use `--latest` or `HIGHWATER_LATEST=1` to open the most recently changed session instead of Home. A view link takes precedence. Bookmark the viewer address ending in `#/home` to open Home explicitly.

### Project grouping

Home, the catalogue and session headings use the same rules for each session's recorded working directory. Without a match, folders with the same name and case form one project, even in unrelated repositories. **No project** includes sessions without a folder name and [bundled exclusions](../src/server/projects.json) such as temporary workspaces.

Create `highwater/projects.json` under `$XDG_CONFIG_HOME` on macOS or Linux (use `~/.config` if unset or relative), or under `%APPDATA%` on Windows. `--projects-file <path>` overrides `HIGHWATER_PROJECTS_FILE`, which overrides the default. Restart Highwater after editing.

These rules group the checkout and its worktrees under **Atlas** and put the checkout's `scratch` folder under **No project**:

```json
{
  "mappings": [
    { "path": "~/src/atlas/scratch", "project": null },
    { "path": "~/src/atlas", "project": "Atlas" },
    { "path": "~/worktrees/*/atlas", "project": "Atlas" }
  ]
}
```

Highwater applies the first matching rule to the folder and its subfolders, so list exceptions first. Use absolute paths or start at `~` (your home directory). `*` matches one folder. Project names must be non-empty and are case-sensitive; `null` means **No project**. Add `"agent": "pi"` to a mapping to restrict it to Pi.

Highwater checks your mappings before the bundled rules. To skip the bundled rules, add `"disableDefaults": true` beside `mappings`. If the file is unreadable or any mapping is invalid, Highwater warns and uses only the defaults. A missing file triggers a warning only if you specified its location.

### Figures cache and prompt search

By default, the standalone viewer stores session figures, references, file fingerprints and the prompts you type in a local SQLite database. This [local storage](architecture.md#local-access-and-storage) is separate from the provider's prompt cache.

- `--no-prompt-search` or `HIGHWATER_NO_PROMPT_SEARCH=1` stops indexing and searching typed prompts. Statistics remain available and catalogue search can still match the first prompt. The server that writes to the cache deletes indexed prompts when search is off.
- `--no-session-cache` or `HIGHWATER_NO_SESSION_CACHE=1` keeps figures and search in memory. Highwater rebuilds them on each start without opening or deleting an existing cache.
- `--no-session-figures` or `HIGHWATER_NO_SESSION_FIGURES=1` leaves the cache unopened and disables Home statistics, list figures and typed prompt search. You can still search the catalogue and analyse sessions.

Only one server can use a cache file at a time. A second server warns in the terminal and uses memory. Disabling search there won't delete stored prompts. To use the file, stop the first server, then restart the second.

#### Delete stored prompts

1. Disable prompt search for future starts. Stop all Highwater servers using the cache.
2. Find `sessions-<hash>.db` in `~/Library/Caches/highwater` on macOS, `%LOCALAPPDATA%\highwater` on Windows or `$XDG_CACHE_HOME/highwater` on Linux (`~/.cache/highwater` if unset or relative).
3. Delete the database and any files with the same name plus `.lock`, `.lock.readers`, `-wal`, `-shm` or `-journal`. Check each set of session locations and any custom file selected with `--session-cache <path>` or `HIGHWATER_SESSION_CACHE`.

Deleting the cache leaves session logs intact. Highwater recreates the database when it starts with caching enabled.

### Troubleshooting

#### No sessions found

Compare the locations in the terminal or viewer with the [source options](../README.md#options). Each explicit location replaces only that agent's defaults. For example, `highwater serve --no-default-sources --pi-root ./sessions` reads only Pi sessions from that folder.

#### Missing search results

Check indexing progress beside the list. If you reach the limit of 200 prompt matches, add more words. See [which prompts Highwater indexes](data-semantics.md#prompt-search-api).

#### Figures are missing or out of date

You can use the list while Home shows **Reading sessions**, but rows can change order. After a connection failure, choose **Retry** or wait for the next [automatic check](architecture.md#live-updates). A failed refresh can leave a [cached analysis](architecture.md#local-access-and-storage) on screen with a warning.

If Home shows [only the catalogue](viewer-reference.md#refreshes-and-unavailable-figures), check for `--no-session-figures` or a calendar or calculation error. Project, agent, search, **Changed** and child grouping still work. **Today** needs the reporting calendar.

If a model, provider, cost or **Today** filter blocks the list, Home names the unavailable filters. Clear just those filters, choose **Retry statistics** if offered or wait for the next check. When statistics return, Home reapplies your dates, sort and remaining filters.

For unexpected figures, open **Diagnostics** under **Session details** or in the affected inspector. **Copy diagnostic details** includes identifiers and diagnostic codes. Check the text before sharing it.

### Agent-specific session details

- Claude Code, Codex and the Copilot app and CLI record Git branches. Highwater shows recorded branches, not your current checkout.
- In Codex, follow **Forked from** to the source session when available.
- OpenCode first prompts can appear after the list loads. Restart Highwater to refresh an edited or reverted first prompt. Prompt search skips OpenCode child sessions.

See the [session catalogue](data-semantics.md#session-catalogue) and [source guides](data-semantics.md#sources) for what each agent records.
