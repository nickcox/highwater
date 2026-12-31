# Highwater viewer reference

[First session walkthrough](user-guide.md#getting-started) · [Calculations and sources](data-semantics.md) · [Troubleshooting](user-guide.md#troubleshooting)

## Home

### Dates, groups and intervals

Home starts with **All projects**, including **No project**, and no selected interval. The time zone beside the dates applies even if your browser uses another zone.

**Cost per prompt** and **Cache-read share** each show one line for the whole selection. The breakdown ranks groups by the selected figure. Cost per prompt includes estimates and doesn't measure the cost of answering a particular prompt. See the [example across midnight](data-semantics.md#worked-example).

Use the × beside the interval dates to clear the selection. A link or browser history entry can override your choice of **Daily**, **Weekly** or **Monthly** without changing the saved setting.

### Session titles and identifiers

Home shows the first prompt below the title unless the two match. If Highwater generated the title, a distinct prompt becomes the link instead. For example, for **Atlas · 12345678**, the identifier **12345678** moves beside the agent. Sorting by **Session** still uses the original title.

For a blank OpenCode title, Home uses the first prompt or **Untitled session**. When the prompt becomes the link, the identifier beside the agent is the public `opencode-…` reference, a hash of the session ID.

The session heading shows the title, project and last change when available. The **child session** label appears for OpenCode children, Claude Code subagents and Codex guardian reviews and spawned subagents. For Claude Code and Codex it includes the subagent type when recorded.

### Refreshes and unavailable figures

Home keeps your place in the chart, session list and expanded child lists during [live updates](architecture.md#live-updates). If a list page disappears, that list returns to its first page. A chart showing the latest intervals keeps following them.

If the connection drops or sessions change repeatedly during a refresh, Home keeps the last results that match your view. Changing the search, list filters, sort or page clears the rows until the new list loads. Home clears old figures when the server restarts or reports them unavailable.

In **Catalogue · All dates** without figures, a sort that needs figures temporarily switches to **Last changed**, newest first. See [how to restore the list](user-guide.md#figures-are-missing-or-out-of-date).

### Parents and forks

In the parent, select the tool result and follow the link under **Child session**. Return via **Child session of** to select the same result if Highwater can identify it. [Codex](sources/codex.md#not-supported) links spawned subagents to their parent session but not to the tool call that started them.

For a Codex fork, **Forked from** skips intermediate sessions with no responses and links to the nearest earlier session with a chart, if available.

## Session details

Below the cost total, check how many calls lacked a price or were failed attempts. Mixed sessions show separate per-token and [API-equivalent](data-semantics.md#cost-assessment) amounts. Select **About session cost** for the pricing basis.

Open **Session details** to see:

- **Usage breakdown** (tokens and cache-read share) and **Session metadata** (including compaction count) above the table. The information button beside the share gives call counts excluding failed attempts with placeholder counters.
- **Per user turn**, with the number of user-started turns in the heading. The table gives the average, median, P90 and maximum for calls, cost and elapsed time. Select the elapsed time information button for the number of estimated durations. Older analyses may lack [turn statistics](data-semantics.md#user-turns).
- **Diagnostics**, with usage and estimate coverage, token-turns, reconciliation with reported input, tokeniser methods and profiles. If the agent recorded a cost, this section includes the total, even $0, and notes any gaps.

## River navigation

### Move between calls and turns

The crosshair tracks the call nearest the pointer. The toolbar shows the visible call range when space permits. To zoom, pinch or scroll while holding Ctrl or Command. You can also [drag to zoom or pan](user-guide.md#compare-calls-at-the-same-scale).

- With no pin in **Fit all**, **Next call** pins call 1. **Next turn** pins the start of the first recognised turn. When zoomed in without a pin, navigation starts from the call nearest the centre of the view.
- **Previous turn** goes to the current turn's first call, or the preceding turn's first call if you're already at the start. **Next turn** goes to the next turn's first call. Both skip calls outside recognised turns. The buttons appear only for sessions with recognised turns.
- Stepping or entering a **Call number** keeps the zoom and selected item. Highwater scrolls the target into view if it's near or beyond an edge. Escape in the field cancels the edit and keeps the pin and item.

The [call and turn shortcuts](user-guide.md#keyboard-controls) work in the River, not Composition. Highwater ignores them while you type or use an input method editor. Tabs, list boxes and other controls keep their own arrow keys. Ctrl, Command and Alt shortcuts work as usual.

### Read the markers and scale

A band below the call axis and faint lines through the River mark the pinned call's turn. If any two ticks in view are too close, Highwater hides all turn ticks except the pinned turn's. A [Pi cache-warming](sources/pi.md#usage-cost-and-timing) diamond stays visible even when the call number doesn't fit.

**Visible calls** includes heights at both edges of the chart, interpolating between calls where necessary. Both scales and both displays include the **Reported input** line and **Unreconciled input** hatching when comparable counts exist.

Hatching shows where reported input exceeds the stack. Request framing and estimation differences can contribute. This approximate gap doesn't affect item counts, lifetimes, token-turns, Composition or costs.

## Bands and selection

### Item types

The legend uses blue for user messages, gold for tool results, teal for assistant messages and lavender for compaction summaries. These colours identify types, not cache status.

Hover over a band for its type, estimated tokens at that call and item count across the session. Click for a breakdown at that call. Enter or Space opens the breakdown for the pinned call or, without a pin, for all items of that type.

The breakdown opens beside the band without scrolling the page. You can scroll its list independently. Scrolling the chart or page closes it. Escape or the close button returns focus to the band.

### Items and colours

Each band shows an item's estimated size at every call that included it. Hover for a preview on wider screens. Selection outlines the band without dimming the others or changing the River's zoom or position.

Item colours match across **Items**, **Composition** and **Context lifespans**. Highwater chooses from ten colours, avoiding those used by neighbours at any call when possible. It favours colours that look distinct in both themes. Adding items preserves earlier colours. Removing one can bring new neighbours together and change their colours.

A replacement keeps its predecessor's colour and position. This applies to new versions, **Unrecorded request context** measured again after compaction or a model change, and matching attachments Claude Code resends after compaction.

### Versions and lineage

A request has one system prompt and one definition per tool name. When one replaces another, the version bands join. A contrasting mark shows a system prompt change. Tool definition bands are too thin for this mark.

The item inspector shows **version N of M** and lists each version's calls and estimated tokens. For a new system prompt, check **Versions** for tools added, definitions changed or tools removed. If none changed, Highwater reports a prompt text change.

Under **Lineage**, follow **Predecessors** or **Successors** to inspect related items. A summary lists its predecessors under **Replaced items**. Expand the count when there are four or more links.

### Compaction markers and flows

If the call that produced a summary immediately precedes the compaction boundary, the marker sits on that call. Otherwise it sits between the calls on either side, or at the edge if the session ends there.

The faint flows between bands appear only in **Items**. Hover over or select a removed item to highlight its flow. Selecting the summary lightly highlights all incoming flows. They show which items the summary replaced, not how much text it kept or how many summary tokens came from each item.

For a [Pi compaction call](sources/pi.md#how-highwater-reads-a-session), the removed items flow into the unrecorded compaction input, then into the summary. Retained items continue across that call.

**Compaction** explains what the agent kept, with counts where available. For example, Copilot can distinguish messages it kept at the start from those added while compaction ran. **Started** shows who triggered compaction and any user instructions. **When** shows when it took effect and, for background compactions, when it began. **Took** gives the duration. Highwater counts removed and retained items separately from the agent's message and token counts. It omits details the [agent](data-semantics.md#sources) didn't record.

## Inspector

### Call and item details

The pinned call shows input, cost and stop reason when available. **Cache-read share** shows the percentage and the counts (cache reads / full prompt tokens), or **Unknown** if Highwater can't measure it. Open **Usage, cache and cost** for the input counts and their shares. When Highwater flags a change, this section gives the adjacent calls' prompt sizes and comparison method.

Within a session, **Context changes**, **Usage, cache and cost**, **Token estimates**, **Content preview** and both **Diagnostics** sections stay open or closed as you left them. **Show more** and **Load more** each read up to 8 KiB of item text from the saved session.

In call **Diagnostics**, **Token estimation** describes the method for the call. For example, `o200k_base (assumed)` means Highwater assumed that tokeniser for the model. The item's **Estimate basis** lists its method, model, call number and coverage. The method can differ from the call's. See [when Profile estimates appear](data-semantics.md#estimate-quality-and-profile-comparisons).

**Copy diagnostic details** copies identifiers and raw diagnostic codes for the selection. If the browser blocks copying, select and copy the text from the field that appears.

### Turn prompts and missing figures

For the Copilot app and CLI and VS Code Copilot Chat, **Turn** can show up to 640 characters of typed text without the agent's additions. **Show more** expands a linked preview longer than three lines. Without typed text, up to two more lines from the stored message can appear below the prompt.

**Whole turn** starts closed and covers only that turn. For **In progress or no end recorded**, the section becomes **So far** and the call position also says **so far**.

- If only the first or last input count is available, a note identifies which one. If both are missing, **Input** shows **Unknown** once.
- Notes explain missing output, calls without prices and gaps in recorded usage, including when no call has recorded usage. See [turns and elapsed time](data-semantics.md#user-turns).

## Cache and cost events

**Cache & cost** is closed by default. Your browser remembers whether you left it open or closed. The chart shares the River's call axis. The exact figures below it stay in place as you pan. They refer to the call under the pointer, or the pinned call when you move away.

The events row groups markers that would overlap. Select a marker to list its events and calls. **Compaction details** selects the summary.

In **Cache**, a missing read count leaves the call without an input split. A dashed square marks missing usage and a circle marks measured zero. A diamond with a solid outline means partial usage; a dashed outline means unsupported usage.

## Composition and lifespans

**Composition** defaults to **Cumulative**. With no pin, it covers the whole session. Token-turns measure repeated input, not provider usage or cost. A notice near the totals or **About these totals** explains incomplete coverage. **List** includes zero estimates.

Only **At call** offers **Compare with provider usage**. It shows the reported prompt, estimated visible context, known request framing and the difference after allowing for framing.

Select an item in Composition, then choose **View details** to scroll to its inspector heading and move keyboard focus there. Hovering or selecting alone doesn't scroll to the inspector.

### Lifespan search and sorting

In **Context lifespans**, marks show compaction boundaries and version changes. The heading shows the total item count and, with filters, the matching count. Search accepts up to 120 characters and checks the label and available short preview of every version. The preview normally contains up to 160 characters.

**Size (tokens)** uses the tokeniser profile with numeric estimates for the most items. It compares the latest versions and puts missing estimates last. The list starts with up to 50 rows. **Show 50 more** adds up to 50 at a time.

Press Enter or Space on a label to select it without changing the pin. You can select items that never appeared in a call, including a summary written at the end of the session. Selecting a label or a segment leaves the current tab and River position unchanged.

## View links and browser history

You can keep using existing view links in 1.x. Reloading, **Back** and **Forward** restore the linked view. Panning and zooming the River update the current history entry. Other navigation, such as pinning a different call, can add entries.

Home links use a project reference instead of the project name. A session reference such as `pi-a83f9c2d71b4` combines the agent prefix and a hash of the native identifier. **Copy view link** removes URL credentials and the query string before `#`. It keeps the [view settings](user-guide.md#view-links) after `#`.

`display=items` or `display=itemTypes` overrides the saved display for that view. Without a display setting, Highwater uses the saved choice, or **Item types** by default. Opening the link doesn't change the saved choice.

If the linked session is missing, Highwater shows a notice. In a new tab or on reload, it selects the first listed session, if any. **Back** and **Forward** keep the current session if available. Highwater uses that session's default view, never the missing session's settings. It rejects ambiguous references.

## Preferences and narrow windows

**Auto** is the default. **Light** and **Dark** ignore changes to the operating system theme. Switching themes preserves the session, selected item, pin and chart position. Theme isn't part of a view link. If local storage is blocked, you can still change settings for the current visit. See [what the browser stores](architecture.md#local-access-and-storage).

Closing **Cache & cost** keeps your chosen mode and units. Closing it with Escape returns focus to its toggle.

In one column, **View call ↓** and **View item ↓** scroll to the corresponding inspector heading and move keyboard focus there without changing the selection or **Follow latest**. In two columns, the inspector appears beside the chart and lifespans only while a call or item is selected. **Clear selection** replaces the jump buttons and can shorten to **Clear**.

In narrow panels, lifespan labels take up to two lines above their bars. **Filter and sort** shows the active filter count. Escape or a click outside closes that menu or **Zoom**. See [layout widths and control placement](architecture.md#frontend).
