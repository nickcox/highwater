# Home statistics API

This is the local client contract for [Home](user-guide.md#home), the default page in the standalone viewer. A session link or a bare address with `--latest` or `HIGHWATER_LATEST=1` opens a session without requesting statistics. The embedded viewer and bb Context do not use this API. See [Home statistics](data-semantics.md#home-statistics) for metric definitions and [live updates](architecture.md#live-updates) for catalogue and index refresh behaviour.

## Request

Send `POST /api/statistics` with `Content-Type: application/json` and one JSON object (maximum 16 KiB). The smallest request is `{}`. Use the same origin as the viewer. Responses are private and not stored. Keep searches, labels, session content and paths out of URLs, history, logs and saved preferences. Only opaque references belong in view links. Treat response text as private, untrusted text, not HTML.

For example, this asks for two daily points grouped by model, with the second day selected:

```json
{
  "from": "2026-06-01",
  "to": "2026-06-02",
  "grain": "day",
  "interval": "2026-06-02",
  "metric": "perPrompt",
  "group": "model",
  "choices": "model",
  "chart": {"offset": 0, "limit": 2},
  "groups": {"limit": 10},
  "sessions": {"limit": 25}
}
```

- `period`: `7d`, `30d`, `90d` (default), `all` or `fixed`. Rolling dates include today on the server. For fixed dates provide both `from` and `to` as inclusive calendar dates and omit `period` or set it to `fixed`. `all` spans the first to last matching dated contribution, including eligible prompts. Its `range` is null if none exist.
- `grain`: `day` (default), `week` (Monday start) or `month`. Intervals are clipped to the requested range. `interval` must be the first included date of one interval, even off the current page. Omit it for the entire range. Alternatively set `undated: true` to select undated activity. Neither selection changes the chart. Clear selection when changing dates or grain.
- `metric`: `cost` (default), `tokens`, `perPrompt` or `cacheShare`. `group` and `choices` independently take `project` (default), `agent`, `model` or `provider`. `choices` pages the available options for one dimension across the snapshot, independent of the filters. Request other dimensions with the same revision.
- `project`, `agent`, `model`, `provider`: each takes a single `ref` from its dimension. Omit to leave unrestricted. A null **name** with a reference means No project or unknown model/provider. Use its reference to select it. References are stable for the same dimension and exact name, including case. Model and provider restrict calls only.
- `chart`, `groups`, `sessions`, `options` and `list.models` are independent pages. Default `offset` is 0, `limit` is 50 (0 to 128). Set limit to 0 to omit items, for example when requesting another session page. Offsets count items from zero, not page numbers. Use offset 0 for an empty collection. Stop before `total`; do not request an extra empty page. Offset cannot exceed 4294967295. The server never substitutes a coarser grain.
- `statusOnly`, `revision` and `listRevision` control polling and consistency as described below. Unknown fields are rejected. Boolean options default to false.
- `allowCatalogueFallback` opts into catalogue results without a report. Send it on all requests, including polls and page requests. Without it, `disabled` still returns only status, with `today` as a date string and `zone: null`. If reporting rules are unavailable, both ordinary and `statusOnly` disabled requests use the operating system's local day. If that day cannot be read, the server returns HTTP 503 `unavailable` rather than substituting UTC or returning null. With figures enabled, missing calendars or calculation failures still return HTTP 503 unless the request opts in.

## Responses and consistency

The first valid Home request activates the existing daily worker. It does not wait for a source scan or for all reads. A pending response can look like this (tokens shortened for illustration):

```json
{
  "generation": "31ca", "catalogRevision": "2", "promptRevision": "1",
  "revision": "a5a0", "listRevision": "a5a0",
  "status": "pending", "catalogComplete": true, "zone": null, "today": "2026-06-02",
  "progress": {
    "total": 1, "checked": 0, "conflicts": 0, "changed": 0, "unavailable": 0,
    "missingCalls": 0, "missingPrompts": 0, "unreadableTraces": 0
  },
  "index": {"status": "disabled"}
}
```

- `pending`: no daily publication yet. A change of the server's time zone or its rules drops the whole report until it has been rebuilt. `loading`: some reads or the catalogue scan are pending. `complete`: all selected catalogue entries checked, not necessarily readable. `disabled`: figures switched off. Pending and disabled responses have no report. Never render these as zero. `zone` is the publication's server zone label, possibly `System local`. Never send a browser zone.
- A session being written to keeps its last complete figures in the report until a newer complete read replaces them. It is still pending: its `read` is `pending`, `progress` does not count it as checked and `status` is `loading`. This follows the session list's rule, so it applies to a file that has grown, and to every session of an OpenCode database after a commit. A file that was truncated or otherwise rewritten, a replaced database, a deleted session, a new parent, a conflicting reference, and a change of time zone or its rules remove the earlier figures, as does a newer read that fails or is incomplete. A truncation or rewrite is recognised only when the listed file does not grow or its start time changes. A file's figures are updated once it has been quiet for 2 seconds, and its earlier figures stay until then. Home does not apply the session list’s ten-second wait to OpenCode. After a commit, Home puts sessions with visible figures and an unchanged modification time last. A newer catalogue scan invalidates the entire batch awaiting publication. While writes continue, repeated scans can delay updates to any session in that batch indefinitely. Home retries after the last write without needing another change. If a commit arrives during a read, Home can show complete figures from that SQLite snapshot as earlier figures while the update is pending. Other sessions listed unchanged stay in the report, new ones are pending and deleted ones are removed at once.
- `progress` counts sessions before filtering, not calls or prompts. `total - checked` are pending. Each conflicting reference counts once as checked and is excluded from groups and sessions. Repeated copies of one locator count once. `changed` and `unavailable` distinguish changed reads from unreadable sessions. `missingCalls` and `missingPrompts` count absent collections on returned daily records, including records with both absent. The latter also count as unavailable. `unreadableTraces` counts sessions with fallback data. Do not add overlapping counts.
- `index.status` is `enabled`, `disabled` or `unavailable`. When enabled, `indexed` and `total` count eligible index entries and `truncated` says whether the search exceeded 200 typed prompt hits. The index refreshes independently and can lag an edit. File references shared by different files are excluded from typed search and index progress until the conflict resolves. A surviving file cannot inherit the removed copy's prompt hits. Both files remain in the ordinary catalogue. The index never supplies measurements.

Keep a request sequence per view and remember the complete inputs including selection, list controls and page. A response belongs only to the request that produced it. Discard late responses after changing inputs, navigating away or observing a newer publication. Never use arrival order or compare revision strings numerically.

1. Start without tokens. Poll with `{"statusOnly":true}` and the same `list.text`, without tokens, while the view is open. Poll even without catalogue events, including after midnight. A status request returns only the common fields above, not validation of group membership or page positions. Catalogue events can prompt an earlier poll. Home also says in its header when sessions left to read, or sessions changed during reading, number more than the smaller of 10 and one tenth of the total, and more than one, or when every session is checked but the catalogue is incomplete. It says so only once this has lasted two seconds, and checks the status every second meanwhile, except after saying that the session list is incomplete. Those checks reload nothing until a mentioned period ends; Home then polls once at once. It also checks every second while the status is `pending`, at most ten times before leaving it to the usual poll, and polls at once when a check finds that this has ended.
2. Copy `revision` into requests for additional pages, details and filter choices. It identifies the server generation, catalogue and prompt revisions, scan, daily publication, reporting rules and server date. Use `listRevision` as well for the same search. It also checks index progress, the capped hit references and their excerpts. Reset it when changing search. Neither token identifies the requested controls. Always compare the saved inputs too.
3. On a new revision request the current selection again without tokens. Keep session, chart and child offsets across revisions, including index updates. On `invalidPage` return only the missing page to the start. A chart following the latest intervals continues to follow them. Replace the old results together. Keep the last results for the same view together, marked busy while refreshing, including during automatic retries. A change of dates, grain, filters or selection removes affected results after 500 ms or on failure, whichever comes first. A metric or grouping change keeps the previous results until the request finishes or fails. A change of search, sort, list filters or session page removes the rows immediately but leaves the report and chart in place. If only `listRevision` changes, refresh the list and index status. Do not combine pages across revisions. Each tab can query independently; there is no server-side current selection or retained history.
4. For full catalogue metadata use `GET /api/sessions`. Each session includes the resolved `project` name or null for No project. This request also starts discovery of OpenCode first prompts. When a prompt becomes available, the catalogue revision changes, so the next statistics poll sees a new `listRevision`. Do not use the catalogue's whole-session figures for Home. Open `GET /api/sessions/{id}/analysis` for the full session, not just the selected calls.

## Report

`loading` and `complete` include `range` (`start`, `end`) and `selected` (the same range or the selected interval, even off the chart page). `selected` is null for undated activity or an empty all-dates range. `figures` covers the selection. `undated` covers all undated contributions under the same filters. Four paged collections have `total` and `items`:

- `options`: `{ref, name}` pairs in exact name order, unnamed first.
- Set `includeFilterOptions: true` on a full report to receive `filterOptions` keyed by dimension. Each page has the same `total` and `items` as `options` at offset 0 and limit 128. A page larger than 16 KiB of JSON is omitted. Request missing pages and subsequent pages with `choices`, `options` and the returned `revision`. Set `options.limit` to 0 on the full request to avoid repeating projects.
- With that flag, `selectedOptions` gives the resolved `{ref, name}` for each active filter, independently of page order. For names longer than 1,024 UTF-8 bytes it gives the zero-based offset instead. Use the first page or request that offset with limit 1. Either object can be absent when it has no entries.
- `chart`: `total` counts all intervals. `series` lists up to five `{ref, name}` groups in full-range rank order, then `{"other":true}` if necessary. Other is not a filter. Each item has `interval` (`start`, `end`), overall `figures` and `groups`, an array of measurements aligned with `series`, including gaps. All dates in the requested window are represented.
- `groups`: `{group, figures}` items ranked for the selection, including individual groups in Other. Ties use the stable group key. Use the same interval selection with `chart.limit` set to 0 to inspect all groups for an interval.
- `sessions`: list results described below. List-only changes do not affect the other collections or measurements.

Selecting Tuesday in the [worked example](data-semantics.md#worked-example) returns these `figures`:

```json
{
  "active": 1, "prompts": 0, "missing": {"calls": 0, "prompts": 0},
  "cost": 0.4, "tokens": 305.0, "perPrompt": null, "cacheShare": 0.06666666666666667,
  "details": {
    "calls": 1, "peakInput": 300, "combinedEntries": 0, "failedPlaceholders": 0,
    "bounds": [0.4, 0.4], "recorded": {"qualifying": 1, "bounds": [0.4, 0.4]},
    "estimated": {"qualifying": 0, "bounds": null}, "apiEquivalent": {"qualifying": 0, "bounds": null},
    "free": 0, "missingTime": 0, "missingUsage": 0, "noPrice": 0,
    "tokens": {"qualifying": 1, "missingInput": 0, "missingSecond": 0, "missingBoth": 0, "unavailable": 0, "sums": [300, 5]},
    "cache": {"qualifying": 1, "missingInput": 0, "missingSecond": 0, "missingBoth": 0, "unavailable": 0, "sums": [300, 20]}
  }
}
```

`active` counts distinct sessions with matching calls. `prompts` counts independently dated eligible prompts. `missing.calls` and `missing.prompts` count sessions whose corresponding eligible data could not be included, including pending reads. A recognised child can have missing calls but never missing [eligible prompts](data-semantics.md#cost-per-prompt). This does not change raw read progress, session status or typed search. Missing reads apply to every date. For project and agent they are group-specific. For model and provider they cover the selected projects and agents because missing calls cannot be assigned to a target. Conflicts are reported separately. A zero count with missing reads is not confirmation of no activity. Display recovered counts as incomplete. With no usable measurements, show unknown or pending, not a measured zero.

`details.calls` includes failed placeholders and counts each combined entry once. With no calls there is no call activity; with calls but no usable value the metric is null. A numeric zero is measured. Cost is the lower of the unrounded USD `bounds`. `recorded`, `estimated` and `apiEquivalent` give qualifying counts and bounds by category. Add `free` for the total priced call count. Unpriced calls are `missingTime + missingUsage + noPrice`. Show `failedPlaceholders` separately for every metric. Bounds can be null with qualifying calls if the sum is unsafe.

`tokens` and `cache` samples each have counts by exclusion reason and paired `sums` for qualifying calls only. The first value is full input; the second is output or explicit cache reads respectively. `missingInput`, `missingSecond` and `missingBoth` count calls missing only the first value, only the second or both respectively. `unavailable` includes rejected pairs. Null sums with qualifying calls mean overflow. `cacheShare` is a fraction, not a percentage. Use the returned ratios and distinct counts, never sums or averages of displayed ratios or daily counts.

## Session list

For example, to show matching roots with more than $0.25 in own cost before rollup:

```json
{
  "period": "all",
  "list": {"text": "example", "since": "2026-06-01T00:00:00Z", "over": 0.25, "tree": true, "sort": "cost"},
  "sessions": {"offset": 0, "limit": 20},
  "chart": {"limit": 0}
}
```

- `list.text` matches all whitespace-separated words case-insensitively across title, project, directory, first prompt, branches, ID, filename and matching models, **or** a [typed prompt search](data-semantics.md#prompt-search-api) hit anywhere in the session. Maximum 1000 characters including whitespace and 64 terms. Whitespace alone clears the search within that limit. Show the index status and truncation; catalogue matches are not capped. Do not put search text in a GET request.
- `promptSnippet` is a plain-text excerpt for a direct typed prompt match on the requested page. It is null for other rows, including navigation ancestors. The server takes up to 400 characters from the index snippet and adds ellipses and a closing marker if needed. Highlight text between U+E000 and U+E001. Never interpret the excerpt as HTML.
- `changedToday: true` selects sessions whose last modification falls on the server's `today`, using the same local calendar and revision as the chart. Do not derive midnight from the browser's date or the zone label. At server midnight refresh the results with the new revision. Alternatively, `since` is an inclusive last-modified timestamp with offset. Keep the same instant while paging. Both filters exclude unknown modification times. Combining `changedToday: true` with `since` returns `invalidRequest`.
- `over` is a strict non-negative USD threshold on the matching direct lower bound. Alternatively `unknownCost: true` requires matching calls without usable cost. `catalogue: true` also lists sessions with no selected calls, including unreadable sessions. It allows project and agent restrictions but not model or provider filters. It never adds activity to the report.
- `sort`: `changed` (default), `started`, `size`, `title`, `project`, `agent`, `model`, `calls`, `cost`, `peak` or `duration`. Default descending; use `ascending: true` to reverse. Missing values sort last. Ties use latest modification then ID. Text order is exact, not browser locale order.
- Flat results list direct matches. With `tree: true`, omit `parent` for roots or supply a session ID as `parent` to page its immediate children. `sessions.matches` counts direct matches across all levels; `sessions.total` is the number of rows at this level. Each item has `id`, `parent`, `matched`, `promptMatch`, `matches` (matching sessions in this branch) and `children` (visible child branches). Navigation ancestors have `matched: false`. `direct` is the matching session's own `details` or null. `combined` is `details` for matching calls in the branch, null outside tree mode or without calls. Show it only when collapsed. Use direct values when expanded. Calls, cost and peak sort by the displayed branch in tree mode. Never add combined and descendant values.
- `metadata` gives `title`, `firstPrompt` (null when unknown), `isChild` (true if a parent reference was recorded, even when `parent` is null), `project`, `agent`, `gitBranch` (last recorded branch other than `HEAD`, or null, not the repository’s current checkout), `gitBranches` (first 20 distinct branches in order of first recorded use, where history is available), `moreBranches` (number omitted), `started`, `changed`, `size` in bytes and `durationMs`. These are catalogue fields, not period measurements. `fallbackId` is null for a supplied nonblank title. For generated file titles it contains only the identifier characters visible in `title`, or an empty string if none are visible. For a missing or blank OpenCode title it contains the public session reference. Home displays a blank title as **Untitled session** without changing the catalogue value. Home strips a leading Markdown heading marker from the first prompt and suppresses blank prompts and prompts that match the displayed title with or without its heading marker after normalising whitespace. It shows a distinct prompt below a supplied title or in place of a generated title, including on child rows. Only the latter case shows the identifier separately. Title sorting still uses `title`. Duration uses only the current listing or exact figures for that revision. It is null if either time is missing or the end precedes the start, even if the catalogue still displays earlier figures during an edit. `read` is `ready`, `pending`, `changed`, `unavailable`, `callsOnly` or `promptsOnly`. `traceFallback` flags a failed trace read.
- `model` is the display model with the most matching calls, or null. `modelCount` counts distinct display names. In tree mode both include matching descendants, even on a navigation-only ancestor. Model sorting uses this leading name, then the branch call count in the same direction for equal names. Use `directModel` and `directModelCount` when expanded. These describe only the session's own matching calls and are null and zero for navigation-only ancestors.
- Set `list.modelSession` to the ID of a session with matching calls and page `list.models`. With `tree: true` this returns combined counts and also accepts ancestors with matching descendants. For direct counts request `tree: false` without `parent`, keeping the same filters and revisions. Reset offsets when changing scope. `sessions.models.items` contains `{ref, name, calls}` ordered by decreasing calls then increasing exact name. The first item gives the leading model. Identical names across levels count once with their calls added.
- As in the [session catalogue](data-semantics.md#session-catalogue), unnamed calls, empty names and `<synthetic>` do not appear in display model counts or pages. They still count towards total calls. Metric groups, filters and coverage retain their original model keys.

## Failures and opt-outs

Errors return `{"error":"staleRevision"}` or another fixed code. HTTP 409 `staleRevision` requires fresh pages. If repeated changes prevent a consistent refresh, keep the last results that match the current view and try again on the next check. For `pendingReference`, keep the requested selection and retry as loading advances. For `unknownReference` or `ambiguousReference`, show a notice, never pick another group. HTTP 400 `invalidRequest`, `invalidRange`, `invalidInterval`, `invalidPage` or `invalidSearch` requires correcting the input. HTTP 413 `tooLarge` requires a smaller body. If a check, refresh or list request fails to connect, keep only results that still match the current view. Warn once that they may be out of date, offer Retry and continue polling. Clear the warning on a successful check or when another error replaces it. Request missing rows and interrupted pages again on recovery. Discard the old results on a new server generation, `pending` or `disabled`. On HTTP 503 `unavailable`, clear stale figures and retry later: the server may have failed to read the catalogue or compute the report, so it cannot confirm that the figures are usable. The normal origin protections also apply.

`--no-session-cache` computes in memory. `--no-prompt-search` disables typed search, not catalogue matching or prompt counts. With `--no-session-figures`, no statistics or prompt index is started.

### Catalogue results without figures

With `allowCatalogueFallback: true`, full responses can include `catalogueOnly` instead of a report. Its values are `disabled` (status `disabled`), `calendar` (status `calendarUnavailable`) and `calculation` (an unsafe aggregate count, status `loading` or `complete`). `statusOnly` never includes rows or runs the calculation. Retry a failed calculation with a full request, not just a poll. Revisions distinguish catalogue results from reports. A `calculation` response also includes `pollRevision` and `pollListRevision`. Compare these opaque tokens with the `revision` and `listRevision` from a concurrent status poll. Use the full response's own `revision` and `listRevision` for paging. Pending publications, incomplete reads, stale revisions, invalid requests and failures to obtain the catalogue do not trigger this fallback.

These responses include `options`, the requested bounded filter choices where available and `sessions`, but no chart, groups or aggregate measurements. Use the catalogue across all dates without changing the requested dates. Ignore row read states for presentation. Figure sorts temporarily use last changed descending. If the reporting calendar is unavailable, `zone` and `today` are both null, including in status polls. Today cannot be evaluated. Absolute `since` still works.

`sessions: null` means a model, provider, cost or unavailable Today filter prevents listing sessions. It does not mean zero matches. Keep sending the original filters until the user clears them or the server can honour them. Never substitute an unrestricted list.

## Synthetic measurement

Build with `cargo test --locked --bin highwater --no-run`. Run the printed unit test executable directly with `server::totals::daily::tests::home::synthetic_home_load --exact --nocapture`, setting `SYNTHETIC_SESSIONS` to `32` then `2048` in separate processes. On macOS prefix each executable invocation with `/usr/bin/time -l` for peak process RSS in bytes. This excludes Cargo and compilation. The test uses only temporary Pi files and an isolated cache, without prompt indexing. It reports scan and load through the last batch, then mean router time over ten all-date model queries (including serialisation), response bytes, daily row count and SQLite bytes including WAL and shared memory. Warm load reopens the same cache. There are no timing thresholds.
