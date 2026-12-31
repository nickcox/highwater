# Highwater bb plugin

The Context tab works for Pi, Claude Code, Codex and OpenCode threads. It uses the shared Highwater session view and updates from bb thread events. A Context row in the thread card, or a segment above the composer in narrow panes, shows a small summary and opens the tab.

The plugin runs a private Highwater server on the agent's machine, finds the current session through its HTTP API, and prepares compressed analyses and small summaries for bb. It does not read or modify session files itself.

## Requirements

Requires bb 0.51 or later.

## Try the Context tab

In a Pi, Claude Code, Codex or OpenCode thread, select the [Context summary](#context-summary) or choose **+ → Context** in the right panel. You can also find Context in the panel's file/action search. The tab shows the session summary, **Latest call**, River, Composition, inspector and lifespans. It follows bb's theme and uses smaller text, controls and gaps than the standalone viewer. Standalone theme controls and view links aren't available in the tab.

The River defaults to **Item types** with the **Visible calls** scale, so recent calls fill the chart's height. Choose **Session scale** to compare them with the whole session. The tab saves your scale and display choices.

### Follow latest

While **Follow latest** is highlighted, each new call becomes the pinned call. A green dot means the view is current and an amber dot means it's updating. The River shows as many recent calls as fit at about four pixels per call. **Fit all** shows the whole session. Neither **Fit all** nor resizing the panel changes whether you're following.

To stop following and keep the pin, select **Follow latest** again. You can also pan or zoom until the newest call marker leaves the view. Your pin and selected item stay as they were. Pinning another call or closing the pinned call also stops following.

While following is off, new calls leave the River where you put it. Moving back to the newest call doesn't resume following. Select **Follow latest** to resume.

In a single column, the River and Composition header shows **View call ↓** for a pinned call and **View item ↓** for a selected item. Each button takes you to the corresponding detail panel. In a wide view, **Clear selection** replaces these buttons and clears both the item and the pin. While following, **Clear selection** and Escape clear the item but leave the latest call pinned.

### Inspect the latest call

**Latest call** shows input and its change since the previous call, cost, tools invoked after the response and the largest items in context. The panel lists up to five added items and five dropped items, largest first. Where available, it gives estimated tokens for each item and totals for all additions and removals. When you stop following, the panel describes the pinned call instead.

Choose **Details** to open the model call inspector. **Back to latest call** returns without changing the selection. In Claude Code threads that use the Agent SDK, the transcript can lack turn duration markers. Highwater then [estimates elapsed time](../../docs/sources/claude-code.md#calls-and-context) from the prompt and final reply where possible.

### Refreshes and errors

The tab only requests analyses while visible. Hiding the tab pauses requests without losing pins or selections; reopening it checks for changes. Editing a message or clearing context resolves the session again, so an old session is not kept on screen. If a refresh fails, the tab keeps its last analysis, and the Context row and compact summary keep their last figures; their tooltips say that the figures may be out of date and why. An error replaces the figures only when there are none for the current session.

Refreshes start at least two seconds apart. The usual interval is five times the previous request and JSON processing time, up to 30 seconds. Retry and opening a view use the two-second minimum. Signals received during a request are retained. When a bb thread becomes idle, the plugin schedules a final refresh after at least one second, subject to the same rate limit. Large sessions can therefore update more slowly. A new session file that is not found yet, and temporary failures such as a session that changed while being analysed, an unavailable source, a timeout or a stopped Highwater process, are retried up to three times under the same rate limit. After that the next thread event tries again, and opening the tab or showing the row starts a new set of retries. Other errors are not retried automatically.

If download or startup fails, check the error message in the tab and choose **Retry**.

Analyses contain session content and travel through bb. The plugin tries the first Highwater executable on the agent machine’s PATH if it reports the pinned version or newer. If there is no compatible executable or it fails to start, the plugin uses its privately cached release or downloads it, verifies the archive’s SHA-256 hash and checks the executable’s version. GitHub receives only binary download requests, not session content. Later starts recheck the cached executable and work offline. If the download takes longer than ten seconds, the Context tab and row show that Highwater is downloading. They check again every three seconds while visible. These checks do not count towards automatic retries or delay later refreshes. Closing the tab does not cancel the download.

**OpenCode requires lazy OpenCode lookup.** The published Highwater 1.3.0 binary supports OpenCode in the standalone viewer but lacks this capability. If the selected binary lacks it, you can build a compatible binary from the plugin's source checkout. Run `cargo build --release --locked` at the repository root on the environment host. Set **Highwater binary** (`binaryPath`) to the absolute path of `target/release/highwater` (`highwater.exe` on Windows). The plugin checks the capabilities announced at startup because different builds can report the same version. If you replace a running binary at the same path, restart the plugin worker to use it.

Setting **Highwater binary** (`binaryPath`) explicitly bypasses automatic selection and downloads. Choose Highwater 0.9.0 or later. The next request cancels any download in progress and uses the chosen executable.

## Installation and upgrades

Install from the bb marketplace with `bb plugin install highwater` or from GitHub with `bb plugin install 'git:https://github.com/nickcox/highwater.git@^1.0' --tag-prefix bb/ --plugin highwater`. Both use `bb/vX.Y.Z` release tags. Avoid the default branch because its UI may be newer than the published binary.

- Use `bb plugin outdated` to check for compatible releases and `bb plugin update highwater` to install one. A Git range of `^0.9` excludes 1.0. If your tag prefix is already `bb/`, run `bb plugin update highwater --range '^1.0'` to change the saved range and install the latest compatible 1.x release.
- If you installed with `--tag-prefix bb-plugin-`, changing the range alone will not find releases after 0.8.0. Reinstall using a command above. **Removal deletes plugin settings and stored data.** Before running `bb plugin remove highwater`, record `showContextSummary` and `binaryPath` with `bb plugin config highwater` and back up any plugin files you need. After installation, restore your settings in bb. The managed binary can be downloaded again.

## Context summary

Above the composer, the summary shows a coloured bar beside bb's current context-window percentage. Each segment is sized by its share of estimated input tokens in the latest recorded model call and uses the matching Context River colour. Hover over the summary or focus it with the keyboard to see each item type’s percentage share and token count. When the latest call has no usable token estimates, the summary shows only the usage percentage.

In the wider thread card, the **Context** row shows the same bar when estimates are available, alongside tokens used and total window capacity. Its tooltip shows bb's usage percentage separately from the estimated breakdown of the latest call. It also shows the number of calls and compactions when present. Both layouts indicate when usage is unavailable.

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

Ordinary tests use generated Pi sessions, synthetic OpenCode databases and copies of the Claude Code and Codex fixtures under this repository's ignored `target/` directory. They do not use existing conversations or session files. The process, SDK host and server round-trip tests use the release binary. UI tests mount the real embedded view through the SDK slot harness; scheduler tests use fake timers. CI runs the plugin checks on Linux and macOS, not Windows.

Provisioning tests use synthetic archives and stubbed HTTP responses, covering checksum and size failures, HTTPS, slow and stalled downloads, cancellation, concurrent installation, cache corruption and the absence of a fallback to older releases. `npm --prefix integrations/bb run test:release` separately downloads all five real pinned archives, starts the native binary with no Highwater on PATH, and checks offline reuse. That acceptance suite requires internet access.

## Server behaviour

For local development, install from the repository root with `bb plugin install path:./integrations/bb`. The **Highwater binary** setting defaults to an empty string. When it is empty, the plugin checks PATH before using the pinned release. A non-empty value bypasses downloading, including a command such as `highwater` to deliberately use PATH. Set an override with `bb plugin config highwater set binaryPath /absolute/path/to/highwater`; changes apply on the next request without a reload.

- `GET /api/v1/plugins/highwater/http/analysis?threadId=thr_…` accepts only a thread ID, never a session ID or path. It returns gzip JSON with an ETag, or a bodyless `304` for an unchanged analysis. Invalid input returns `400`; unavailable session states return `409`. Highwater errors keep their original status, code and message. Once the thread's session is identified, the app compares `X-Highwater-Session` with the summary's `session` field so it never keeps one session's figures for another. Both use a SHA-256 digest of the native ID for OpenCode and the agent's session ID for other providers. The header value is URL-encoded. The analysis body still contains the native session ID.
- **Show more** fetches up to 8 KiB of text for the selected item on demand. The plugin looks up the current session from the thread again for each page. With an older Highwater binary, the tab uses the expanded preview included in the analysis.
- The `threadSummary` RPC accepts `{ threadId, ifNoneMatch }` and returns a small summary with current bb context usage, including on an unchanged result. It never sends an analysis body to the caller. Its results carry the same ID in `session`.
- Each request resolves the thread's provider, latest identity and environment again. The plugin searches thread events from newest to oldest for a `thread/identity` record or a completed context clear, skipping unrelated operations. If it finds a completed context clear first, the thread has no current session until the next prompt records an identity. Providers other than Pi, Claude Code, Codex and ACP OpenCode (`acp-opencode`) remain unsupported.
- The server joins at most 16 pieces and 64 MiB of compressed analysis, closes every opened transfer, and retries an expired transfer once. Cancellation stops that request, not other callers' shared host work. Plugin disposal aborts active requests.
- Coalesced thread events publish `thread-advanced` with `{ threadId, idle: false }`; idle and failure publish `idle: true`. No background service, schedule or stored thread mapping is used.
- HTTP and RPC use bb's local origin guard. This is not authentication: requests without an Origin are accepted by bb's local API. If you expose bb remotely, access to session content depends on the access controls you put in front of bb.

## Host behaviour

- No process starts when the module is loaded. The first request starts a server on an ephemeral loopback port.
- The host sets `HIGHWATER_NO_SESSION_FIGURES=1` and `HIGHWATER_LAZY_DISCOVERY=1`. If Highwater announces `Highwater capability: lazy-discovery-v1` before its listening line, the host uses `/api/sessions/resolve` instead of downloading a session list. Highwater still walks the configured folders, but only reads transcript metadata for matching filenames. It cannot detect a duplicate native ID under an unrelated filename until that file is requested. The [API documentation](../../docs/data-semantics.md#lazy-discovery) describes matching and refresh behaviour.
- For OpenCode the host passes existing `opencode.db` and `opencode-stable.db` files under `$XDG_DATA_HOME/opencode` (default `~/.local/share/opencode`) to the same server in `HIGHWATER_LAZY_OPENCODE_DBS`, a JSON array of paths. Older binaries ignore it. The plugin requires both the lazy discovery announcement and `Highwater capability: lazy-opencode-v1` for OpenCode. It never searches filenames for an OpenCode ID. Highwater rejects a database file that is a symbolic link without following it. A symbolic link, unreadable file or invalid database prevents Highwater from confirming a unique OpenCode match, even if the other database has one. Other providers remain available.
- The latest `thread/identity.providerThreadId` selects the exact OpenCode session. Resuming keeps the ID. A fork uses its own ID, not `fork_session_id`. Child sessions with `parent_id` are excluded. The normal [OpenCode analysis limits](../../docs/sources/opencode.md) still apply. The row uses bb's context usage, as for other providers.
- For other providers, binaries without the lazy discovery announcement use the original catalogue and ETag checks. Version alone does not select the lookup method. A lookup failure is not a missing session and does not trigger a catalogue download.
- Each plugin release pins the Highwater release with the same version, because the plugin's embedded UI is built from the same source as that binary. The PATH executable must report the pinned version or newer. The managed release must match the pin exactly. An explicit binary must report at least 0.9.0. The Context tab header shows one version when the pinned and running versions match. Otherwise it shows both, pinned first (`?` if the running version is unknown). Newer versions are shown without a warning. Older or unknown versions warn that some views may not work. Hover over the versions for details. If the tab cannot find an executable at the explicit path, correct or clear `binaryPath` in the Highwater plugin settings. Downloads are available for macOS arm64/x64, Linux arm64/x64 (glibc 2.35 or newer), and Windows x64. On other platforms, use a compatible executable on PATH or set an explicit override.
- The plugin downloads the pinned archive over HTTPS and lets `fetch` follow redirects. It checks the final URL uses HTTPS and verifies the archive’s size and SHA-256 hash before opening it. Downloads can take up to five minutes. Downloads stop after 30 seconds without data. Extraction and validation have a separate 20-second limit. Archive and executable hashes are pinned in `host/binary-release.json`; remote checksums are never trusted at runtime.
- The plugin writes the executable and MIT licence to a private staging directory, checks that the executable reports the pinned version and installs the directory by atomic rename. No system installer, elevation or PATH change is used. Existing OS security settings are not changed.
- Binaries live under the host's plugin data directory, in `binaries/VERSION/TARGET-SHA256/`. The cached executable is rehashed before a new process starts; a running server is reused without hashing on each refresh. Concurrent requests share one download. The host retains its worker until installation finishes, even between status requests. If installation fails, the tab shows the error and a Retry button. The worker returns the same error until you select Retry or 60 seconds pass. After that, the next request can try again. It never substitutes an older cached release. Old caches are not automatically deleted.
- For Pi, the plugin checks `BB_PI_BRIDGE_SESSION_DIR` in the host worker's environment, not the Pi provider's settings. If the value is non-empty, the plugin looks only in that directory. Otherwise it looks in `plugins/provider-pi/bridge-data/sessions` under the bb machine's data directory, then in `~/.bb/pi-bridge-sessions`. If both directories exist, the plugin starts a second Highwater process only if it cannot find the session in the first directory.
- Claude Code uses `CLAUDE_CONFIG_DIR/projects` or `~/.claude/projects`. Codex uses `CODEX_HOME` or `~/.codex`. Its UUID must match the complete UUID suffix in a `rollout-…-UUID.jsonl` or `.jsonl.zst` filename. Archived main sessions and forks are eligible. Subagents are excluded.
- The plugin passes `--pi-root` and `--no-default-sources` so Highwater reads only the locations the plugin selects. If the Pi directory does not exist, the plugin supplies an empty, private Pi directory. The process restarts when source directories appear or disappear, the binary path changes, or the child exits.
- Version probes have a five-second timeout and are hard-killed on timeout or worker disposal. Worker disposal stops the server with SIGTERM, followed by SIGKILL after two seconds if necessary. For startup failures unrelated to downloads, the 60-second wait applies after the third failure.
- Analyses and summaries share in-flight loading per process generation and session. Each fetch revalidates its cached ETag. A cancelled caller stops waiting without cancelling shared work for other callers. At most two different analyses load concurrently.
- Compressed analyses are cached for two sessions. Cached and active-transfer buffers share a 64 MiB limit. Transfers are immutable, expire after 60 seconds and can be explicitly closed. Each raw piece is at most 4 MiB before base64, below bb's 8 MiB JSON result limit.
- Each local Highwater HTTP request has a 20-second timeout. Session lists are limited to 64 MiB. Analyses are limited to 128 MiB uncompressed and 64 MiB compressed. These bounds do not cap total process memory: parsing, compression and HTTP buffers require additional working memory.
- Analyses include session content. They travel through the bb server to the requesting client; summaries follow the same route. The plugin sends nothing to another service and does not persist analyses.

## Scope

The Rust server uses no bb code or services. It looks for bb's Pi sessions by default and recognises bb system, agent and workflow messages. Its existing listening-line format is tested as an external startup contract. The TypeScript package depends only on public bb SDK surfaces and ordinary runtime dependencies. `skills: []` prevents adding agent instructions to every thread.

Thread mentions in the Context tab show resolved titles. Select a mention in a content preview to open the thread in a split pane. Unknown or deleted threads keep their IDs. Titles are cached only while the tab is open.
