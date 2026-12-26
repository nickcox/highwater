# Cross-session statistics for Highwater

**Approved design for the first version.** Home is now implemented. This document retains the original proposals and acceptance checks. See the [user guide](user-guide.md#home) for current behaviour and the [Home API](home-api.md) for the client contract.

Home answers three questions: how much usage was recorded over time, which projects,
agents, models or providers contributed, and which sessions explain a particular interval?

## Home and session navigation

With no view link, both `highwater` and `highwater serve` would open **Home** by default. Passing `--latest`
to either command or setting `HIGHWATER_LATEST=1` would restore the current behaviour of opening the most
recently changed session. An explicit Home or session link takes precedence over both options.
The [bb Context view](user-guide.md#in-bb) still opens the current thread, not Home.

On Home, show all sessions active in the date range across **All projects**, including **No project**.
Use the existing [session browser](../web/src/lib/components/SessionBrowser.svelte) on Home when statistics
are unavailable. See [Opening a session](user-guide.md#opening-a-session). There is no separate Browse sessions page or button.

- The Highwater logo links to Home. **Home / Atlas / Session** means the session was opened with the
  project filter set to Atlas. Atlas returns to those results. Home clears the project filter.
  A session opened without a project filter needs only **Home / Session**.
- Opening a row shows the normal, full session, even when the row covers only one day or model.
  Back restores the Home view, including search, sort order, expanded children and scroll position.

### Proposed view links

Offer **Copy view link** on Home as well as in a session. These URL fragments illustrate the proposal,
not a published format:

- `#/home` opens Home explicitly, even with `--latest`.
- `#/home?period=30d&project=p7k2&metric=costPerPrompt&groupBy=model` shows **Cost per prompt** for the last
  30 days when opened, with model contributions for the project with opaque ID `p7k2`.
- `#/home?from=2026-06-01&to=2026-06-30&granularity=weekly&interval=2026-06-08` keeps the dates fixed
  and explicitly selects **Weekly** and the week starting 8 June.
- `#/session/<ref>?call=42` opens the referenced session with call 42 pinned.

Bookmarks, Back, Forward and reload restore the linked view. On Home, restore **Date range**, **Chart granularity**
and **Interval selection** separately, along with the metric, grouping and filters. A granularity specified
by a link or history entry takes precedence without replacing the last manual choice. Resolve both rolling
ranges and fixed calendar dates in the [serving machine's time zone](#dates-and-sessions). Links, history
and saved preferences never specify a time zone.

Do not save searches across visits. Use opaque project references, including for **No project**. Keep project names,
search text, session content and local paths out of URLs. If a reference matches no group or several,
show a notice and never substitute another group.

Retain the [existing session link behaviour](user-guide.md#view-links), including River or Composition,
River display mode, Composition scope, approximate visible call range, pinned call and selected item.
Read existing links throughout 1.x and write the new format. Defer any incompatible removal to a major release.

### Layout and filters

**Provisional layout:** put date and filter controls above four selectable figures and one chart.
Beside the chart, show a short ranked breakdown for the selected metric, with the value and active session count
for each group. Put it below the chart on narrow screens. Expand or page through the breakdown in place to see
all groups. Keep the session count, search and sortable session list immediately below, even without a project filter.

- **Date range:** offer the last 7, 30 or 90 calendar days (default 90), all dates and a custom range.
  Show the local time zone of the machine running Highwater beside the dates. Rolling ranges include today
  on that machine, even if the browser is already on a different date.
- **Chart granularity:** default to **Daily** regardless of range length. Keep the chosen **Daily**, **Weekly**
  or **Monthly** setting during navigation and across changes to rolling ranges, custom dates or all dates.
  Remember the last manual choice locally across visits where possible, without relying on SQLite. If no
  [link or history entry](#proposed-view-links) specifies a granularity, use that choice or fall back to **Daily**.
- **Interval selection:** select at most one chart bar or point. Initially none is selected, so all four figures,
  the breakdown and the session list cover the whole date range.
- **Project** and **Agent** (the harness) filter sessions for both calls and prompts. **Model** and **Provider**
  filter calls only. Selecting a breakdown row applies that filter.
  **Group by** chooses one of the same four dimensions, initially Project, independently of filters and metric.
  Changing it does not select a group.
- **Session list only:** search, last-changed and session cost filters narrow the rows, not the figures,
  chart or breakdown. Label these controls and show the matching count. Filter each session by its own cost
  for the selected calls before combining rows. Sorting and child expansion change only presentation.
- Keep catalogue search and [typed prompt search](data-semantics.md#prompt-search-api). Search matches sessions,
  not individual calls: a prompt outside the dates can match an active session. Show indexing progress and
  truncation. To search across projects from Atlas, clear the project filter without losing the query or dates.
  Clearing search restores the filtered rows. Never calculate statistics from a capped search response.

### Figures and coverage

Beside **Cost (USD)**, show the number of unpriced calls if any. Show **Tokens** without a count subtitle.
Use the recorded prompt count as the subtitle for **Cost per prompt**. Beside **Cache-read share**, show
how many tokens the qualifying calls read from cache. On Home, omit billing disclaimers and repeated
**Partial** labels on figures, breakdowns, session rows and tooltips. Leave the session viewer unchanged.

Show one subtle amber indicator beside **Coverage & dates** only when the filtered figures have missing
measurements. Give it an accessible name and a cue other than colour. Small local cues may identify affected
values. Show pending reads, indexing progress and errors such as unreadable sessions separately. Distinguish
measured zero, **Unknown** (activity but no usable value) and no activity.

In **Coverage & dates**, show exact counts of contributions and exclusions by metric and reason for the
current selection. Count failed placeholders separately. Explain that calls and prompts each count on their
own dates, but only matching calls determine session rows and active counts. Show undated calls and prompts
separately from dated totals. Distinguish missing prompt data from a confirmed count of zero. Include the
same information in group and interval details, not below the chart or in the chart tooltip.

### Chart interaction

Keep each day accessible on desktop and mobile for the default 90 days and longer daily ranges. Space out
date labels as needed, but never regroup the data to fit. Hover or focus to inspect an interval without
changing the selection. Keep the tooltip readable on narrow screens. Show only the interval dates, the
total (overall value for a ratio) and compact values by group.

For the chosen **Group by** dimension, rank groups by the selected metric over the full filtered chart range,
breaking ties by stable group key. Show the top five and combine the rest as **Other** for display only.
Keep membership, order and colours stable across intervals and on selection. Distinguish missing values from
measured zeros in the tooltip. Show no value where there is no activity for that metric.

- For **Cost (USD)** (the default) and **Tokens**, stack the groups in each bar. Match the tooltip to the
  stack's groups, order and colours.
- For **Cost per prompt** and **Cache-read share**, draw one overall line with gaps where there is no ratio.
  Compare the top five groups and **Other** in the tooltip. Show sample sizes in the breakdown. Never stack
  or average ratios. For Cache-read share, divide summed reads by summed input on the same eligible calls,
  including for **Other**. For Cost per prompt, label model and provider values as **Contributions** in the
  tooltip and breakdown. Use the [same prompt count](#cost-per-prompt) for all of them, including **Other**.

Click a bar or point, or activate it by keyboard, to filter the figures, breakdown and sessions immediately to
that interval, not to the series under the pointer. Rank the breakdown by interval values, listing groups in
**Other** individually and retaining groups with unknown values. Keep the full date range and chart values in
view and highlight the interval. Click it again or remove the dated chip beside the chart to clear it. Another
interval replaces it. There is no confirmation button. Changing the metric or grouping preserves the interval
selection. Changing the date range or chart granularity clears it.

## What counts

Start with the normalised model calls selected by the [source readers](data-semantics.md#sources), not catalogue
row totals. Count each call once in its own session, including recorded compaction calls and retained failed attempts.
Respect active branches and exclude recognised copied calls from forks. Input sent again by a new call still counts.
Where the source combines several calls into one entry, count the entry once and flag the limitation.
Do not infer extra calls from cumulative counters. If two copies of a session cannot be distinguished or
reconciled, flag the conflict and exclude them rather than adding both or picking one arbitrarily.

Use recognised parent links for navigation, not as evidence of all delegation. A fork is not a child.
A collapsed parent row shows the combined figures for the matching parent and descendant calls, labelled as such.
Expanding it shows each session's own figures instead. A matching child remains reachable even if its parent
has no matching calls. An ancestor shown only for navigation does not count as active.
There is no separate subagent spend metric.

### Dates and sessions

All statistics views and tabs use one time zone: the local zone of the machine running Highwater, not the
browser's zone. There is no selector or startup override. Use the offset that applied at each instant,
including for historical dates, rather than applying today's offset to the whole range.

Read and [price](../src/analysis/mod.rs) each call individually. Use the [call time](data-semantics.md#timing)
`recordedAtMs` or, if unavailable, `startedAtMs`. Assign the whole call to that instant's local date, even if the
call crossed midnight. Use that date for the call in all four figures. If neither time is usable, keep the
call **Undated**. [Pricing](../src/pricing/mod.rs) requires a time even for a recorded charge.

Date each prompt independently by its recorded event timestamp in the same zone. This is when the source
recorded the prompt, not necessarily when the user submitted it. A missing or invalid timestamp leaves the
prompt **Undated**. Never substitute a call time for a prompt time or vice versa. Neither uses session start,
last activity or file modification time.

Include both the first and last local dates. Use calendar days, weeks starting on Monday and calendar months,
limited to the requested dates. A day need not be 24 hours.

A session is **active** only if it has a matching call on a selected date. A prompt or file change alone
adds no active session or row, even when the prompt counts towards [Cost per prompt](#cost-per-prompt).
A session belongs to one [project group](#project-grouping) but can contribute to several days, models or
providers. Count distinct sessions over the whole selection, never the sum of daily or group counts. Derive row
cost, calls, models and peak recorded input from matching calls only. Label metadata such as last changed separately.

Allow the same list to show undated contributions separately and, without an activity filter, catalogue sessions
with no calls or unavailable figures. Do not claim those sessions were active on a date.

### Metric definitions

**Cost (USD)** uses the [existing combined cost](data-semantics.md#cost-assessment) for the chart, rows and
Cost per prompt. In the details, show recorded per-token charges, dated per-token estimates and
**Subscription API equivalent** separately. Known free calls contribute zero. The API equivalent covers only
subscription calls, priced at the lab's dated API rates rather than the subscription fee or the agent's estimate.
The combined cost is neither a bill nor a comparison that reprices every call at API rates.

Sum unrounded lower and upper amounts, using exact amounts for both ends. Plot and rank by the lower amount
and disclose the range. Unpriced calls leave a partial subtotal, or **Unknown** if none are priced. Exclude
[placeholder counters](data-semantics.md#usage-and-missing-values) from failed attempts. **No project** does
not indicate missing measurements or affect metric eligibility.

**Tokens:** sum reported full prompt input and normalised output for calls with both totals known.
If either is missing, neither contributes. Exclude failed placeholders. Measured zeros qualify, and status
alone never disqualifies a call. Input already includes cache reads and writes. Normalised output counts
reasoning exactly once. Do not use local context estimates or add [report subtotals](report.md#json) that
may cover different calls.

In the [coverage details](#figures-and-coverage) for the figure, each chart interval and each breakdown group,
count qualifying calls, calls with missing measurements and failed placeholders separately. Use the same dates
and filters as the value, including the Agent filter, not the whole catalogue. If only some calls have both
totals, retain their subtotal, even when zero. If calls match but none qualify, show **Unknown**, not zero.
If no calls match, show no activity.

**Cache-read share:** use [session summary eligibility](data-semantics.md#cache-and-cost-policies), not the
River's per-call display. Divide summed explicit reads by summed full input on exactly the same eligible calls.
Missing reads are not zero. Zero reads over positive input give 0%. No sample, zero input or unsafe sums give **Unknown**.

#### Cost per prompt

Divide the known cost of matching calls in the period by the number of eligible prompts recorded in that
period. This compares spend with prompting frequency. It does not measure what answering a particular
prompt cost. There is no need to match prompts to calls or identify complete turns.

- **Cost:** use the same unrounded lower bound of the combined cost as **Cost (USD)**. Count each selected call
  once on its own date, including calls in recognised child sessions, compaction, automated work and retries.
  Never add a collapsed parent's totals to its descendants' costs.
- **Prompts:** count [typed prompts](../src/domain/prompt.rs) from catalogue sessions without a recognised
  parent. Include a fork's own prompts. Exclude all prompts in recognised child sessions, even those that
  search can find. Count eligible prompts even if the session has no matching calls on that date or no
  priced calls at all.

Use each reader's existing branch, ownership and duplicate detection rules. Count one accepted record or
message, not its text parts, lines, search hits, API calls or turns. Keep genuine repeated submissions even
when text and timestamps match. Include queued and steering messages and commands when classified as typed.
Exclude inherited history, parent tasks and recognised automation. The count covers what the readers recover,
not every human input. For example, an unanswered message may be absent and unmarked automation may look typed.

With at least one prompt and some measured cost, divide the known subtotal by **all** eligible prompts.
Measured zero gives $0 per prompt. Show missing measurements in the
[coverage indicator and details](#figures-and-coverage) without discarding the known subtotal.
With prompts but no priced calls, distinguish **Unknown** (calls matched) from no call activity (none
matched). With zero prompts, show no ratio, not $0, even if there was spend. When combining intervals or
groups, include costs and prompts even from those with no ratio.

- **Project or Agent:** divide each group's cost by its own prompt count. For **Other**, sum the included
  groups' costs and divide by the sum of their prompt counts.
- **Model or Provider:** divide each group's cost by the shared prompt count for the same dates and selected
  projects and agents. A model or provider filter changes only the numerator. Never restrict prompts to
  sessions that used that model or provider. For **Other**, sum its costs and divide by the shared count once.
  Explain in the details that these are contributions to Cost per prompt, not averages for prompts sent to
  particular models or providers.

### Worked example

In the local time of the machine running Highwater, a session without a parent records one typed prompt
on Monday and none on Tuesday. A call to model A at 23:58 on Monday costs $0.20 and reads 80 of 100 input
tokens from cache. A call to model B at 00:02 on Tuesday costs $0.40 and reads 20 of 300 input tokens from cache.

- **Monday:** the session row shows one call and $0.20. Cost per prompt is $0.20 / 1 = $0.20.
  Cache-read share is 80 / 100 = 80%.
- **Tuesday:** the row shows one call and $0.40. Zero prompts means no ratio for Cost per prompt.
  Cache-read share is 20 / 300 (about 6.7%). Opening the row shows both calls.
- **Both days:** one active session. Cost per prompt is ($0.20 + $0.40) / 1 = $0.60.
  Cache-read share is (80 + 20) / (100 + 300) = 25%.

Group both days by Model. A contributes $0.20 / 1 and B contributes $0.40 / 1. Filter to B alone and
Cost per prompt is $0.40 / 1 = $0.40. Monday still has one prompt but no matching call or active session.
Tuesday still has a $0.40 call but no prompt. Neither day alone has a ratio under this filter.

## Project grouping

A project is a convenient way to organise sessions, not a repository identity. Assign each session to exactly
one group using its catalogue `workingDirectory`. All its calls and eligible prompts belong to that group.
Use each child's own field, never its parent's. No source reader changes are needed for grouping.

1. The first matching [mapping](#proposed-project-configuration) wins. Stop there, even if it assigns
   `null` (**No project**) or a later mapping is more specific.
2. If nothing matches, use the catalogue's [`projectOf()`](../web/src/lib/session-browser.ts) unchanged:
   strip trailing `/` and `\` separators and take the last component, splitting on either separator. A missing
   directory field or empty result gives **No project**. A deleted directory still has its recorded name.

Group by exact name across agents and across mapped and automatic names. Without mappings, `~/src/Atlas`
and `~/notes/Atlas` group together even if unrelated, while `~/src/Atlas/tests` groups under `tests` and
`~/src/atlas` under `atlas`. A mapping to `Atlas` joins the first group.

Keep **No project** as one selectable group with its own totals and active session count. Include it in
**All projects**. Show group names, not full paths, and use [opaque references](#proposed-view-links) in links.

### Proposed project configuration

At startup, Highwater would read one optional, user-maintained `projects.json` outside the disposable cache.
Use `--projects-file <path>` first, then `HIGHWATER_PROJECTS_FILE`, then the platform default:

- macOS and Linux: `$XDG_CONFIG_HOME/highwater/projects.json`, falling back to `~/.config/highwater/projects.json`
  if `XDG_CONFIG_HOME` is unset or not absolute.
- Windows: `%APPDATA%\highwater\projects.json`.

Embed the default mappings in the binary as a JSON resource. At startup, append the bundled mappings to the
user's ordered `mappings` array in memory. Use the same mapping format and one matcher for both. The only
other top-level property is the optional boolean `disableDefaults` (default `false`). Set it to `true` to
use only the user's mappings. With defaults disabled and an empty array, only `projectOf()` applies.

```json
{
  "mappings": [
    {"path": "~/src/atlas-api/scratch", "project": null},
    {"path": "~/src/atlas-api", "project": "Atlas"}
  ]
}
```

Each mapping requires `path` and `project` (a non-empty, case-sensitive name or explicit `null`). Optional
`agent` restricts the match to one [harness](../src/domain/harness.rs). Match whole path components from
an absolute root or `~` (the local home directory). A prefix matches itself and all descendants, so the
example excludes `scratch` and its descendants from Atlas but assigns `scratchpad` to Atlas. A whole-component
`*` matches exactly one non-empty component, not specifically a date. Never check the filesystem to match a path.

Bundle `null` mappings for known date-organised agent workspaces, `environment-personal-workspace` trees
and specific known system and temporary locations. Limit each to the relevant layout. Do not exclude arbitrary
dated folders, system files or generated-looking names. Use ordinary mappings, not agent-specific parsing.
Validate the exact patterns on each supported platform before implementation.

If the platform default file is absent, use the bundled defaults silently. If the selected file is invalid,
unreadable or explicitly requested but missing, warn without revealing paths or contents. Ignore the whole
file and use the bundled defaults. Restart to apply edits. New versions can update the bundled list.
Never create, migrate or edit the user's file, or merge defaults into it on disk.

## Computing and refreshing statistics

The [figures worker](../src/server/totals.rs) already prices calls without tokenisation.
Its [catalogue totals](data-semantics.md#session-catalogue) cannot answer time or group queries.
Extend that pass without requiring full analysis.

The [file readers](../src/source.rs) already classify prompts during the figures pass. Retain the original
event time through extraction, including for buffered commands and queued messages. Count accepted records
before any concatenation for search.

For [OpenCode](../src/opencode/storage.rs), reuse the message extraction rules from prompt search. Count
prompts in the same committed read and selected layout as the session's calls. Use the message's `time.created`.
Combine eligible legacy text parts before counting a message, or read modern inline messages. Never count
raw parts. For all sources, compute counts independently of the full-text index, search settings, indexing
progress and search result limits.

### Daily call subtotals and prompt counts

Use the [machine's local dates](#dates-and-sessions) for two independent sets of figures per session revision:

- One call subtotal per local call date, model and provider.
- One eligible prompt count per local prompt date, independent of models and providers.

Keep **Undated** entries and coverage by reason for both. Record whether each read succeeded so that
missing data cannot look like zero. The statistics cache holds no individual timestamps, per-call or
per-turn records, prompt text, prompt identifiers, other session content or full analyses.

Take the agent and derive the [project group](#project-grouping) from the catalogue session at query time.
Store neither paths nor projects in subtotals. Changes to user or bundled mappings alone must never require
rereading sources or repricing calls. Aggregate calls and prompts separately before calculating ratios.
Joining daily rows by session and date would lose unmatched contributions and repeat prompt counts across
models and providers.

Each call subtotal retains only what the [metrics](#metric-definitions) and session filters need:

- Call counts, coverage counts by reason and peak recorded input (`null` if no call has complete input).
- Unrounded lower and upper cost sums by category, counting free calls, unpriced calls and failed placeholders
  separately.
- Input and output sums on calls qualifying for Tokens, and paired sums of cache reads and full input on calls
  qualifying for Cache-read share. Keep the qualifying count for each metric.

### Refresh and queries

- Reuse the [SQLite cache and single-writer rules](architecture.md#live-updates). Other processes compute misses
  in memory. Rebuild disposable subtotals from sources independently of project configuration.
- Version the statistics and prompt classification rules. Check file and sidecar fingerprints, figures, analysis
  and package versions and bundled price data. A figures cache hit must not prevent a missing statistics read.
  Recompute affected sessions after source edits or price changes. Replace each session's call subtotals and
  prompt counts atomically and never cache a changing read. Exclude confirmed deletions immediately and prune
  after a complete scan.
- Keep the machine's time zone and relevant rules as statistics metadata, not separate cache variants.
  Check them before reusing daily figures. If the zone or applicable rules have changed, reread the affected
  sources to rebuild only the affected daily call subtotals and prompt counts. Leave catalogue figures and
  prompt search intact. Ordinary daylight saving transitions, filters and chart granularity changes do not
  require a rebuild.
- Aggregate on the server. Label bounded chart data, paged groups and session results with the same reporting
  time zone and statistics revision. Use opaque references in requests and links. Publish in batches, showing
  sessions checked separately from qualifying calls and prompts. Mark pending results and discard responses
  for old selections. Never mix stale and fresh rows or show one zone's figures as another's, even across tabs.
- Initially keep OpenCode statistics in memory, refreshing listed sessions after observed commits. Handle
  database replacement and deletion. Measure repeated reads before relying on a narrower change detector.
- Preserve [cache and search options](user-guide.md#figures-cache-and-prompt-search). `--no-session-cache` keeps
  statistics in memory. `--no-prompt-search` leaves statistics and catalogue search available without a typed prompt
  index. `--no-session-figures` skips statistics and prompt indexing, leaves the cache closed and keeps catalogue
  browsing and individual analysis available without call-based filters.

## First release scope

- **Initial:** Home, the four metrics and [session project grouping](#project-grouping) with optional user
  mappings and bundled defaults. Use the serving machine's local time zone throughout Home. Validate the
  layout. Leave CLI reports, individual session turn statistics and the bb Context viewer unchanged.
- **Deferred:** interactive mapping editing, repricing all comparable calls at API rates,
  period comparisons, efficiency findings and delegation analysis.

## Acceptance checks

- For both standalone commands, check that a bare URL opens Home by default and the most recently changed session
  with `--latest` or `HIGHWATER_LATEST=1`. Check that explicit Home and session links override either setting
  and that bb Context still opens the current thread.
- With no saved choice or link, expect today and the preceding 89 calendar days on the machine running
  Highwater, **Daily** and no interval selection. All four figures, the breakdown and the list must cover
  all 90 days. Inspect all 90 intervals and a longer daily range on desktop and mobile. Check tooltip readability.
- Open the same rolling and fixed links locally and in a remote browser where today differs. Check the zone
  beside the dates, range boundaries, chart intervals, prompt counts and call totals agree across tabs.
  Check that links, history and saved preferences contain no zone.
- For each granularity, select an interval and change to a rolling range, custom dates or all dates. Only the
  interval selection should clear. Check the last manual choice on a new visit with SQLite disabled. With local
  preferences unavailable, check that the choice lasts for the visit and the next visit starts with **Daily**.
- Search across projects, filter to Atlas and select an interval by keyboard and pointer. Change the metric and
  grouping without losing the selection. Check each way to clear it: select it again, remove the chip, change
  the date range or change the chart granularity. Open a session and return. Verify restored state and narrow layouts.
- Copy and bookmark the example views. Reopen them the next day: only rolling dates should move. With **Monthly**
  saved, check that the weekly link, Back, Forward and reload restore **Weekly** and the selected week without
  changing the preference. Restore session selections from new and existing links. Check that searches do not
  persist across visits and URLs contain no project names, search text, session content or local paths.
- Group by Project, then Model, with more than five groups. For Cost and Tokens, compare hover and keyboard
  focus with the stacks, including **Other**, before and after filtering. Check dates, totals, group values,
  order and colours. Select a day when a group in **Other** ranks first. It must lead the breakdown without
  changing the chart.
- For each ratio, check one line and a stable top five by full-range value. In the [worked example](#worked-example),
  add five models in the same session that week, each costing $1 and reading 90 of 100 input tokens from cache.
  Add no prompts. Group by Model. The weekly tooltip should show A and B together as **Other**: 100 / 400 = 25%
  cache-read share and a contribution of ($0.20 + $0.40) / 1 = $0.60 to Cost per prompt. The overall line
  shows ($5 + $0.60) / 1 = $5.60, not the mean of the seven contributions.
- Give five projects one prompt and $1 each, a sixth one prompt and $0.20, and a seventh three prompts and
  $1.20. Group by Project. Expect **Other** to show ($0.20 + $1.20) / (1 + 3) = $0.35, not the mean of
  $0.20 and $0.40.
- Compare metrics, coverage and session rows with a direct calculation from fixture calls and prompt events.
  Include missing counters, unknown models and providers, measured zeros and free calls.
- Check the unpriced call, recorded prompt and cached token counts beside the relevant figures. Verify that
  Tokens has no count subtitle. Check that tooltips distinguish zero, unknown and no activity without
  coverage explanations. Inspect group and interval details for counts, reasons and date rules instead.
- For Tokens, give one agent a call with both totals measured as zero, one with input only, one with output
  only, one with neither and a failed placeholder. Give another agent a fully measured call with non-zero usage.
  Group by Agent, then filter to the first agent. Expect zero in both the figure and its breakdown row, with
  one accessible amber indicator beside **Coverage & dates**. Inspect the figure, group and a week containing
  all five calls: expect one qualifying call, three with missing measurements and one failed placeholder.
  Exclude only the measured call by date and expect **Unknown**. Exclude all calls and expect no activity.
  Restore the dates and filter to the fully measured agent alone. Check that the indicator clears.
- Reproduce the [example](#worked-example) with each day as the range and as a selected interval, then both
  days together. Select Tuesday on the Cost chart, then switch to Cost per prompt and check the gap. Repeat
  with separate providers. Check contribution labels and filtering. Adding a call after Monday, priced or not,
  must not change Monday's figures.
- With A and B on separate providers, add a second session with one Monday prompt and no calls. Over both days,
  filter to B or its provider and expect $0.40 / 2 = $0.20 and one active session. Put the second session in
  another project and agent. Group and filter by each: the first group alone gives $0.40 / 1, the second
  has one prompt but no call activity. Search, last-changed and session cost filters must change only the list.
- With two prompts, one $0.20 call and one unpriced call, expect $0.10 per prompt and the coverage indicator.
  Replace the priced call with a known free call: expect $0 with missing cost coverage. Remove the free call:
  expect **Unknown**. Remove the unpriced call too: expect no call activity, still two prompts and no ratio.
  Check counts and reasons for figures, groups and intervals. A failed placeholder never supplies a measured zero.
- Give a parent one prompt and $0.20 of calls. Add a recognised child in the same project with a searchable
  prompt and $0.40 of calls. Expect $0.60 / 1 whether collapsed or expanded. Check that priced retries,
  compaction and automated calls add cost once without adding prompts for recognised automation.
- Check each reader against dated and undated prompt records. Include queued and steering messages, commands,
  multiline and multipart messages, identical submissions, duplicate representations, abandoned branches,
  inherited prompts, a fork's own prompts and parent tasks. Check that a missing or invalid prompt time stays
  **Undated** even with a dated call. For calls, check `recordedAtMs`, then `startedAtMs`, then **Undated**
  even with a dated prompt and recorded charge. Neither missing date removes the other dated contribution.
- Compare counts with prompt search disabled, indexing incomplete and matches above the search cap. Distinguish
  failed reads from empty results. Check OpenCode legacy parts, ignored and synthetic text, large inline prompts
  and mixed layouts. A concurrent commit must not mix prompt and call revisions.
- Check forks and nested children. Expanding a parent must not change totals. Check that the three cost components
  sum to the combined figure and only subscription calls enter the API equivalent.
- Compare call and prompt dates with historical local offsets across both daylight saving transitions. Check
  that new tabs, different browser zones, ordinary transitions, filters and granularity changes reuse the same
  daily figures. Restart with a different machine zone or changed rules. Check that only affected statistics
  are rebuilt, not catalogue figures or prompt search. Late responses must not mix zones or revisions.
- Compare unmatched sessions with `projectOf()` for both separators, trailing separators, deleted paths and
  nested folders. Check that identical automatic and mapped names merge and case variants stay separate.
  Reopen a bookmark for a group that no longer exists. Expect a notice, not a different group.
- Filter to **No project**. Check totals and distinct active session counts for missing, empty and separator-only
  `workingDirectory` values and `null` matches. Include a child whose parent is in Atlas. Check **All projects**
  includes these sessions and that the child does not count towards Atlas.
- Test the [example mappings](#proposed-project-configuration) on the exact paths, deep descendants and
  `scratchpad`. Reverse the list: `scratch` must now join Atlas. Check component boundaries, the optional
  agent constraint and `~/teams/*/api` with zero, one and two components between `teams` and `api`.
- Expect **No project** for each bundled exclusion. Check that unrelated dated folders, system files and
  generated-looking names outside those layouts still use `projectOf()`. Override an exclusion with a user
  mapping to Atlas. Update the bundled list. Check that new exclusions apply but the override still wins.
  With `"disableDefaults": true`, check that only replacement mappings apply and an empty list restores
  `projectOf()` everywhere. Neither startup nor updates may write user configuration.
- Check [file selection](#proposed-project-configuration) on each platform with neither, either and both
  overrides set. A missing default is silent. For malformed, unreadable or explicitly requested but missing
  files, expect a warning without paths or contents. With `"disableDefaults": true` and one empty project
  name, check that the whole file is ignored and bundled defaults still apply.
- Change only user or bundled mappings. Verify regrouping without rereading or repricing calls or changing
  unfiltered totals. Recreate the cache from the same sources and configuration. Compare groups and statistics
  with the original results. Check that missing statistics are rebuilt even with cached figures. Exercise
  concurrent reads, edits, deletions, price changes, OpenCode commits and each opt-out above. Confirm
  [report CLI scope and JSON formats](report.md#json) are unchanged.
- During implementation, measure actual row counts, SQLite size including indexes, memory use, cold and warm
  load times, refresh times and query latency on small and large catalogues.
