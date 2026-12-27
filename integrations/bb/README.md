# Highwater bb plugin

The Context tab works for Pi, Claude Code and Codex threads. It uses the shared Highwater session view and updates from bb thread events. A Context row in the thread card, or a segment above the composer in narrow panes, shows a small summary and opens the tab.

The plugin runs a private Highwater server on the agent's machine, reads its catalogue and analyses through the existing HTTP API, and prepares compressed transfers and small summaries for bb. It does not read or modify session files itself.

## Requirements

Requires bb 0.51 or later.

## Try the Context tab

Once the plugin is installed and enabled, open a Pi, Claude Code or Codex thread, show its right panel, select **+** (New tab), then **Context**. You can also find Context in the panel's file/action search. The tab shows the session summary, a Latest call panel, River, Composition, inspector and lifespans. While Follow latest is on, each new call is pinned and summarised in the Latest call panel, and the River shows the most recent calls that fit at about 4 pixels per call. The tab starts in **Item types** unless you previously selected **Items**. The tab starts with the Visible calls scale; if you choose Session scale, the tab remembers your choice. The tab uses the embed's compact density: smaller text, controls and gaps than the standalone viewer.

Panning or zooming until the newest call marker is out of view stops following without changing your pin or selected item. Pinning another call or selecting the highlighted **Follow latest** button also stops following. Moving back to the newest call, using **Fit all** or resizing the panel does not resume following. Select **Follow latest** to resume.

In a single column, the River and Composition header shows **View call ↓** for a pinned call and **View item ↓** for a selected item. Each button takes you to the corresponding detail panel. In a wide view, **Clear selection** replaces these buttons and clears both the item and the pin. While **Follow latest** is on, it clears only the item and keeps the latest call pinned.

In the Latest call panel, **Details** opens the model call inspector. **Back to latest call** returns to the panel without changing the selection.

The view follows bb's light or dark theme. It only requests analyses while visible. Hiding the tab pauses requests without losing pins or selections; reopening it checks for changes. Editing a message or clearing context resolves the session again, so an old session is not kept on screen. If a refresh fails, the tab keeps its last analysis, and the Context row and compact summary keep their last figures; their tooltips say that the figures may be out of date and why. An error replaces the figures only when there are none for the current session.

Refreshes start at least two seconds apart. The usual interval is five times the previous request and JSON processing time, up to 30 seconds. Retry and opening a view use the two-second minimum. Signals received during a request are retained. When a bb thread becomes idle, the plugin schedules a final refresh after at least one second, subject to the same rate limit. Large sessions can therefore update more slowly. A new session file that is not found yet, and temporary failures such as a session that changed while being analysed, an unavailable source, a timeout or a stopped Highwater process, are retried up to three times under the same rate limit. After that the next thread event tries again, and opening the tab or showing the row starts a new set of retries. Other errors are not retried automatically.

Analyses contain session content and travel through bb. The plugin tries the first Highwater executable on the agent machine’s PATH if it reports the pinned version or newer. If there is no compatible executable or it fails to start, the plugin uses its privately cached release or downloads it, verifies the archive’s SHA-256 hash and checks the executable’s version. GitHub receives only binary download requests, not session content. Later starts recheck the cached executable and work offline. If the download takes longer than ten seconds, the Context tab and row show that Highwater is downloading. They check again every three seconds while visible. These checks do not count towards automatic retries or delay later refreshes. Closing the tab does not cancel the download.

Setting **Highwater binary** (`binaryPath`) explicitly bypasses automatic selection and downloads. Choose Highwater 0.9.0 or later. The next request cancels any download in progress and uses the chosen executable.

## Installation and upgrades

Install from the bb marketplace with `bb plugin install highwater` or from GitHub with `bb plugin install 'git:https://github.com/nickcox/highwater.git@^1.0' --tag-prefix bb/ --plugin highwater`. Both use `bb/vX.Y.Z` release tags. Avoid the default branch because its UI may be newer than the published binary.

- Use `bb plugin outdated` to check for compatible releases and `bb plugin update highwater` to install one. A Git range of `^0.9` excludes 1.0. If your tag prefix is already `bb/`, run `bb plugin update highwater --range '^1.0'` to change the saved range and install the latest compatible 1.x release.
- If you installed with `--tag-prefix bb-plugin-`, changing the range alone will not find releases after 0.8.0. Reinstall using a command above. **Removal deletes plugin settings and stored data.** Before running `bb plugin remove highwater`, record `showContextSummary` and `binaryPath` with `bb plugin config highwater` and back up any plugin files you need. After installation, restore your settings in bb. The managed binary can be downloaded again.

## Context summary

Above the composer, the summary shows a coloured bar beside bb's current context-window percentage. Each segment is sized by its share of estimated input tokens in the latest recorded model call and uses the matching Context River colour. Hover over the summary or focus it with the keyboard to see each item type’s percentage share and token count. When the latest call has no usable token estimates, the summary shows only the usage percentage.

In the wider thread card, the Context row shows the label, the same coloured bar when estimates are available, and bb's current usage on one line. Its tooltip distinguishes current window usage reported by bb from the bar's estimate of the latest call's composition. It also shows the number of calls and compactions when present. Both layouts indicate when usage is unavailable.

Select the summary to open the Context tab. **Show context summary** is on by default. Turn it off in Highwater's plugin settings to hide the summary in both layouts. You can still open the Context tab from the panel menu. Unsupported agents and threads with no session have no summary. Missing binaries and other failures show a short message that opens the tab for details, unless there are earlier figures for the session to keep showing.

With the tab closed or hidden, only the small summary RPC response is sent to the browser. With both visible, one scheduler starts analysis and summary requests together; the host shares analysis work. Each response keeps its own ETag, and bb usage is refreshed even when the analysis is unchanged. Losing the last tab or row subscriber cancels only the request that is no longer needed.

## Development

Use Node 24 and a Rust toolchain. From the repository root:

```powershell
cargo build --release --locked
npm --prefix integrations/bb ci
npm --prefix integrations/bb run check
npm --prefix integrations/bb test
npm --prefix integrations/bb run build
```

Plugin maintenance scripts live in `integrations/bb/scripts/`. From the repository root, use `python3 integrations/bb/scripts/check-bb-release.py` to check release metadata, `python3 integrations/bb/scripts/pin-bb-binary-release.py VERSION` to review and pin a published binary release, and `python3 integrations/bb/scripts/generate-bb-notices.py` to regenerate dependency notices after installing both packages. The generator inspects the Vite embed build in memory and includes the plugin's runtime dependencies. When updating the SDK, compare `dist/host.js.map` sources with the generator's extra host packages and review which app imports bb supplies through `__bbPluginRuntime`. `scripts/check-bb-plugin.sh` runs the generator with `--check` after installation and fails on stale notices. These scripts resolve paths from their own location, not the working directory. Shared fixtures, Rust builds and embedded-view sources remain in the main repository.

On macOS or Linux, `scripts/check-bb-plugin.sh` also checks the vendor module and runs all host and server checks. The complete repository check includes it with `--full`; the ordinary repository check does not install bb dependencies.

Ordinary tests use generated Pi sessions and copies of the Claude Code and Codex fixtures under this repository's ignored `target/` directory. They do not use existing conversations or session files. The process, SDK host and server round-trip tests use the release binary. UI tests mount the real embedded view through the SDK slot harness; scheduler tests use fake timers. Linux and macOS CI jobs run the same automated plugin checks. Windows plugin execution has not been validated.

Provisioning tests use synthetic archives and stubbed HTTP responses, covering checksum and size failures, HTTPS, slow and stalled downloads, cancellation, concurrent installation, cache corruption and the absence of a fallback to older releases. `npm --prefix integrations/bb run test:release` separately downloads all five real pinned archives, starts the native binary with no Highwater on PATH, and checks offline reuse. That acceptance suite requires internet access.

## Validation and limitations

Interactive checks on macOS arm64 predate the bb 0.51 requirement. They covered live lookup and rendering for Pi, Claude Code and Codex, and editing messages and clearing context for Pi and Claude Code. Automated tests cover Codex forks using fixtures.

Automated host/process checks have passed in Linux and macOS CI. Interactive validation remains limited to the local Mac, since only one enrolled machine was available. Running agents on a different machine from the bb server, Windows plugin execution and remote access have not been validated. Whether a custom Pi session directory set in the provider configuration reaches the host worker remains unverified.

The largest locally linked bb session tested has 1,118 model calls, 3,099 items and two compactions: a 15 MB source file, 11.9 MiB analysis JSON and 1.08 MiB gzip transfer. A full HTTP transfer took 0.80 seconds; the chart was ready 1.87 seconds after opening the tab. Conditional requests had a median duration of 0.41 seconds and a median start interval of 2.08 seconds. Adding a headless-only 1.9-second client delay increased these to 2.40 and 12.02 seconds, consistent with the rate limit.

Observed browser JavaScript heap was about 40 MiB before opening and 235 MiB immediately after rendering. The highest later sample was 569 MiB, falling to 226 MiB after forced garbage collection. This is not total browser memory or a tested capacity limit. Larger analyses have not been browser-benchmarked.

## Server behaviour

For local development, install from the repository root with `bb plugin install path:./integrations/bb`. The **Highwater binary** setting defaults to an empty string. When it is empty, the plugin checks PATH before using the pinned release. A non-empty value bypasses downloading, including a command such as `highwater` to deliberately use PATH. Set an override with `bb plugin config highwater set binaryPath /absolute/path/to/highwater`; changes apply on the next request without a reload.

- `GET /api/v1/plugins/highwater/http/analysis?threadId=thr_…` accepts only a thread ID, never a session ID or path. It returns gzip JSON with an ETag, or a bodyless `304` for an unchanged analysis. Invalid input returns `400`; unavailable session states return `409`. Highwater errors keep their original status, code and message. Once the thread's session is identified, responses carry the agent's session ID, URL-encoded, in `X-Highwater-Session`, so the app never keeps one session's figures for another.
- **Show more** fetches up to 8 KiB of text for the selected item on demand. The plugin looks up the current session from the thread again for each page. With an older Highwater binary, the tab uses the expanded preview included in the analysis.
- The `threadSummary` RPC accepts `{ threadId, ifNoneMatch }` and returns a small summary with current bb context usage, including on an unchanged result. It never sends an analysis body to the caller. Its results carry the same ID in `session`.
- Each request resolves the thread's provider, latest identity and environment again. The plugin searches thread events from newest to oldest for a `thread/identity` record or a completed context clear, skipping unrelated operations. If it finds a completed context clear first, the thread has no current session until the next prompt records an identity. Providers other than Pi, Claude Code and Codex remain unsupported.
- The server joins at most 16 pieces and 64 MiB of compressed analysis, closes every opened transfer, and retries an expired transfer once. Cancellation stops that request, not other callers' shared host work. Plugin disposal aborts active requests.
- Coalesced thread events publish `thread-advanced` with `{ threadId, idle: false }`; idle and failure publish `idle: true`. No background service, schedule or stored thread mapping is used.
- HTTP and RPC use bb's local origin guard. This is not authentication: requests without an Origin are accepted by bb's local API. Remote access depends on the deployment's enclosing access controls and has not been validated. First-release support is local to the bb server's machine.

## Host behaviour

- No process starts when the module is loaded. The first request starts a server on an ephemeral loopback port.
- Each plugin release pins the Highwater release with the same version, because the plugin's embedded UI is built from the same source as that binary. The PATH executable must report the pinned version or newer. The managed release must match the pin exactly. An explicit binary must report at least 0.9.0. The Context tab header shows one version when the pinned and running versions match. Otherwise it shows both, pinned first (`?` if the running version is unknown). Newer versions are shown without a warning. Older or unknown versions warn that some views may not work. Hover over the versions for details. If the tab cannot find an executable at the explicit path, correct or clear `binaryPath` in the Highwater plugin settings. Downloads are available for macOS arm64/x64, Linux arm64/x64 (glibc 2.35 or newer), and Windows x64. See [Validation and limitations](#validation-and-limitations) for the platforms tested. On other platforms, use a compatible executable on PATH or set an explicit override.
- The plugin downloads the pinned archive over HTTPS and lets `fetch` follow redirects. It checks the final URL uses HTTPS and verifies the archive’s size and SHA-256 hash before opening it. Downloads can take up to five minutes. Downloads stop after 30 seconds without data. Extraction and validation have a separate 20-second limit. Archive and executable hashes are pinned in `host/binary-release.json`; remote checksums are never trusted at runtime.
- The plugin writes the executable and MIT licence to a private staging directory, checks that the executable reports the pinned version and installs the directory by atomic rename. No system installer, elevation or PATH change is used. Existing OS security settings are not changed.
- Binaries live under the host's plugin data directory, in `binaries/VERSION/TARGET-SHA256/`. The cached executable is rehashed before a new process starts; a running server is reused without hashing on each refresh. Concurrent requests share one download. The host retains its worker until installation finishes, even between status requests. If installation fails, the tab shows the error and a Retry button. The worker returns the same error until you select Retry or 60 seconds pass. After that, the next request can try again. It never substitutes an older cached release. Old caches are not automatically deleted.
- Pi lookup uses `BB_PI_BRIDGE_SESSION_DIR` when present in the worker environment. Otherwise it looks in `plugins/provider-pi/bridge-data/sessions` under the bb machine's data directory, then in `~/.bb/pi-bridge-sessions`. If both directories exist, a second local Highwater process starts only when lookup needs the legacy directory. This keeps a session readable when both directories contain the same ID. Claude Code uses `CLAUDE_CONFIG_DIR/projects` or `~/.claude/projects`. Codex uses `CODEX_HOME` or `~/.codex`. Its UUID must match the complete UUID suffix in a `rollout-…-UUID.jsonl` or `.jsonl.zst` filename. Archived main sessions and forks are eligible. Subagents are excluded.
- bb may remove daemon-owned `BB_*` variables before starting a host worker. A custom Pi root is therefore honoured when it reaches that worker, but propagation from provider configuration is not yet verified. This must be resolved before claiming custom-root support in the finished plugin.
- The plugin passes `--pi-root` and `--no-default-sources` so Highwater reads only the locations the plugin selects. If the Pi directory does not exist, the plugin supplies an empty, private Pi directory. The process restarts when source directories appear or disappear, the binary path changes, or the child exits.
- Version probes have a five-second timeout and are hard-killed on timeout or worker disposal. Worker disposal stops the server with SIGTERM, followed by SIGKILL after two seconds if necessary. For startup failures unrelated to downloads, the 60-second wait applies after the third failure.
- Analyses and summaries share in-flight loading per process generation and session. Each fetch revalidates its cached ETag. A cancelled caller stops waiting without cancelling shared work for other callers. At most two different analyses load concurrently.
- Compressed analyses are cached for two sessions. Cached and active-transfer buffers share a 64 MiB limit. Transfers are immutable, expire after 60 seconds and can be explicitly closed. Each raw piece is at most 4 MiB before base64, below bb's 8 MiB JSON result limit.
- Each local Highwater HTTP request has a 20-second timeout. Session lists are limited to 64 MiB. Analyses are limited to 128 MiB uncompressed and 64 MiB compressed. These bounds do not cap total process memory: parsing, compression and HTTP buffers require additional working memory.
- Analyses include session content. They travel through the bb server to the requesting client; summaries follow the same route. The plugin sends nothing to another service and does not persist analyses.

## Scope

The Rust server uses no bb code or services. It only knows where bb's Pi provider stores sessions, so that `highwater serve` lists them by default. Its existing listening-line format is tested as an external startup contract. The TypeScript package depends only on public bb SDK surfaces and ordinary runtime dependencies. `skills: []` prevents adding agent instructions to every thread.

Thread mentions in the Context tab show resolved titles. Select a mention in a content preview to open the thread in a split pane. Unknown or deleted threads keep their IDs. Titles are cached only while the tab is open.
