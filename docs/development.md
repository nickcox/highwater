# Highwater development

## Requirements

Rust **1.97 or newer**, Node **24 LTS (24.15.0 or later)** or **26+**, npm, Bash, Python 3, curl and rsync.

`Cargo.toml` declares the Rust minimum, and CI tests it with 1.97.0. The pinned `tiktoken` 5.9.2 uses `u64::isolate_lowest_one`, which became stable in Rust 1.97. A dependency change must keep this minimum, or raise it and test the new one; the Rust edition alone does not guarantee it.

With Nix, `nix develop` opens a shell with Rust, Node 24, Python 3, curl and rsync, and `nix build` builds the package from `flake.nix`. On Linux it also runs the Rust tests; on macOS, Nix builds without a sandbox by default, so the tests would add nothing to `cargo test` there.

## Building

Build the frontend before the Rust binary, because `rust-embed` packs the current `web/dist/` files into the executable. `web/dist/` is committed so that a fresh clone can build the binary without Node; rebuild and commit it whenever the frontend changes.

When changing how the session table's figures are computed, delete the session cache file after stopping servers that use it, or run with `--no-session-cache`. During development, changes to figure code can share a package version and price data with an earlier build.

## Checks

```bash
scripts/check.sh          # locked installs, Rust and frontend checks, live contract, embedded release build
scripts/check.sh --full   # also bb host checks, Chromium, integrated (debug and release) browser checks, large benchmark
scripts/check.sh --full --skip-rust-checks   # as CI runs it: leaves out rustfmt, clippy and the Rust tests

# Optional focused checks:
scripts/check-contract.sh
python3 scripts/generate-third-party-notices.py --check
rustup toolchain install 1.97.0 --profile minimal --component rustfmt --component clippy
RUSTUP_TOOLCHAIN=1.97.0 scripts/check.sh
```

`--full` includes the standard checks, so there is no need to run both before merging. After installing the frontend dependencies, the script builds the frontend and starts the release build in the background. The Rust checks and contract check run in order in one group, while the embed, Python and frontend checks run in another. With `--skip-rust-checks`, the Rust group runs only the contract check.

With `--full`, the frontend group installs Chromium and runs the mocked browser tests after the frontend checks. When both check groups pass, the debug browser smoke test can start without waiting for the release build. The bb plugin checks, release browser smoke test and benchmarks wait for the release binary.

The frontend output stays live. The Rust group and release build each print their output together. Each `[check]` line reports elapsed time for one step; times from overlapping groups do not add up to the total run time.

The checks install npm dependencies with `scripts/npm-install.sh`, which runs `npm ci` in CI and `npm install` locally, so an unchanged folder is not reinstalled. They build the frontend with `scripts/build-web.sh`, which replaces only the `web/dist/` files whose contents changed, so an unchanged frontend does not make Cargo rebuild the release binary.

`.github/workflows/check.yml` runs on GitHub Actions for every branch push and pull request, but not for tag pushes, because a tag points at a commit already checked on its branch. It runs the Rust checks on 1.97 and stable, and `scripts/check.sh --full --skip-rust-checks` on Node 24. It also runs the Rust tests on Windows, and the Rust tests and `scripts/check-bb-plugin.sh` on macOS. `.github/workflows/nix.yml` builds the Nix package on Linux and macOS, but only when the flake or a file the package builds from changes. Its path list must match the fileset in `flake.nix`. Every check also runs locally.

**Contract check.** `check-contract.sh` runs a test-only Rust exporter that uses the production parser, analyser and serialiser, then passes its 138 fresh outputs to the frontend's production `indexAnalysis` validator. The cases cover every tokenisation policy, profile IDs, exposure and economics coverage, summaries at the end of a session, per-call timing and its sources, the largest safe numbers, and totals that exceed them. Controlled estimates go through the same production stages without needing huge test inputs, and invalid inputs must be rejected in Rust before they are exported. The temporary export folder is always removed, and the contract tests fail, rather than skip, when the exports are missing. They have their own Vitest config, so the normal frontend tests never depend on generated files.

**TypeScript.** Both projects use TypeScript 7. The web project needs `@sveltejs/ts-content-mapper` in `tsconfig.json` so TypeScript checks `.svelte` files. TypeScript 7 support in `svelte-check` 4.8.2 is experimental.

**Formatting.** Prettier is configured in `web/.prettierrc.json` for Svelte and TypeScript source, tests and the root TypeScript configs, leaving out the generated `web/dist/`. Run `npm --prefix web run format` to apply it and `npm --prefix web run format:check` to check it.

**Browser tests.** The browser tests use Playwright with Chromium and mocked API responses. Install the browser once with `npm --prefix web run test:browser:install`. Tests run in parallel, including tests in the same file, so each test must set up its own page and data. A file whose tests change a shared fixture, such as the integrated OpenCode and Claude Code tests, sets `test.describe.configure({ mode: 'default' })` to run them one at a time. A run that takes longer than five minutes in total fails. To save desktop and narrow screenshots outside the repository, set `HIGHWATER_BASELINE_SCREENSHOTS=/tmp/highwater-browser-baseline` when running `npm --prefix web run test:browser`.

The full check runs `python3 scripts/browser-smoke.py all` once per build profile. Each source has its own server, port and temporary fixtures, so Playwright can run the suites together. To check one source, use the scripts below. Each uses the debug binary by default, or the release binary when `HIGHWATER_BROWSER_BUILD_PROFILE=release` is set:

- `scripts/browser-smoke-integrated.sh` uses a generated synthetic Pi session, and also checks its cache track and Composition at a pinned call.
- `scripts/browser-smoke-opencode-integrated.sh` generates a separate SQLite database and Pi session, and checks mixed discovery, filtering, OpenCode coverage and cost labels, view links, Composition, refresh after a WAL write, and the narrow layout.
- `scripts/browser-smoke-claude-code-integrated.sh` copies `fixtures/claude-code/projects` to a temporary folder. It checks the Claude Code filter, subagent labels, the coverage notice, the River, Composition, a `304` response, a live append and the narrow layout. It checks that the header explains the API estimate, Session details does not repeat the cost and the session table shows the same amount.
- `scripts/browser-smoke-vscode-copilot-integrated.sh` copies `fixtures/vscode-copilot/User` to a temporary folder, builds its trace database from `fixtures/vscode-copilot/traces.sql`, and checks the VS Code Copilot Chat catalogue and filter, calls with and without trace records (timing, recorded cost, coverage note), a Claude call's cache policy and a `304`.

## Dependency updates

[Dependency report](../.github/workflows/dependencies.yml) runs on Mondays at 04:23 UTC and on request from the Actions tab. Read the run summary for Cargo updates and the installed, wanted and latest npm versions by parent package. The jobs have read-only repository access. They report available updates without failing the build or opening PRs. A failed job means the report may be incomplete.

To reproduce the report, run `cargo update --dry-run --verbose` at the root. In a disposable checkout, run `npm ci --include=dev --ignore-scripts` in each npm project, then `node ../scripts/npm-dependency-report.mjs` from `web` or `node ../../scripts/npm-dependency-report.mjs` from `integrations/bb`. A parent's wanted version may conflict with another parent's requirement or belong to a bundled dependency. Use `npm explain <package>` or `cargo tree -i <crate>` before changing a constraint.

`npm outdated --all` can silently omit packages even when registry requests fail. The report rejects HTTP errors in npm's fetch log and independently checks each direct dependency, including development tools, against the public npm registry's `latest` tag. It fails if an expected update is missing. A tag change between requests can also cause a failure, so retry before investigating. Transitive coverage depends on npm's output and log format. A transitive version resolution failure (`ETARGET`) without an HTTP error can still go unnoticed. Uninstalled optional packages are not reported.

Current exceptions:

- Keep `@types/node` on 24 in both projects to check against the oldest supported Node major.
- Keep Hono on 4.13.28 while `@get-bb/plugin-sdk` 0.6.329 requires `^4.11.9` and `bb-app` 0.52.0 requires `^4.13.23`. The latter also pins its own `better-sqlite3` 13.0.3 and npm 11.21.2. `npm audit` reported 4 high and 20 moderate findings in the development dependency tree, including indirect findings. The underlying advisories affect npm's bundled `tar` and `promzard` (high) and `glob`, `minimatch` and `postcss-selector-parser` (moderate). When updating `bb-app`, run `npm audit --json` and `npm audit --omit=dev` in `integrations/bb`. Check the affected paths under `node_modules/npm/node_modules/` and confirm the production audit still reports no findings. Update the toolchain rather than overriding its bundled packages.
- `cortexkit-tokens` 0.2.1 requires exactly `unicode-normalization` 0.1.24, `unicode-properties` 0.1.3 and `unicode-script` 0.5.7. Axum pins `matchit` 0.8.4. Review tokeniser profile versions, vocabulary files and the notice generator's licence revision when updating tokenisers.

After updates, rebuild the embed and regenerate the release notices as described under Releases. With both npm projects installed, run `python3 integrations/bb/scripts/generate-bb-notices.py` and then `scripts/check.sh --full`. The full check verifies the bb notices after installing the plugin dependencies. Include the rebuilt `web/dist/` and embed in the change.

## Colour schemes

`web/src/lib/theme/palettes.ts` is the single source for named palette metadata, interface tokens, item-type colours and the ten individual-item colours. Add a complete entry to `palettes` to add a scheme; its ID must match its registry key. Set `colorScheme` to the native browser appearance it should use. System always resolves to the registered Dark or Light palette. The top-right picker labels this preference Auto. It shows a three-way Light / Dark / Auto toggle for the two built-in palettes and automatically uses a dropdown when more palettes are registered.

Keep token names semantic and define every token in every palette. Preserve item-kind meanings and individual-item slot ordering. `IndexedAnalysis.itemColorSlotById` stores stable assignments independently of the displayed palette; rendering helpers resolve slots using the active palette. Theme changes must not re-index analysis or recompute geometry.

The Vite plugin in `web/scripts/theme-html.ts` generates the palette CSS and adds a blocking classic script to the document head. It serves `theme-bootstrap.js` in development and emits `web/dist/theme-bootstrap.js` for production. The script is same-origin because the embedded server's Content Security Policy prohibits inline scripts. Both development and production HTML use it. Do not duplicate colours in component CSS or hand-edit the generated HTML. Black and white inside the River's luminance mask encode visibility and deliberately remain fixed; the standalone favicon is fixed artwork too.

The controller stores only the preference in `highwater.theme.v1`, separate from presentation preferences and shared links. Startup and system appearance changes do not write storage. The bootstrap and runtime controller share preference validation. The tests check that both select the same palette.

Run the generic palette/contrast tests and `npm --prefix web run test:browser -- theme.spec.ts` when adding a scheme. The browser tests capture desktop and narrow screenshots under `.playwright/test-results/` and test startup before the application module loads. Review neighbouring chart colours and translucent marks visually as well as checking text contrast. The Dark palette slightly brightens muted text, control borders and the non-read cache pattern compared with the original dark-only interface to meet the contrast checks. Ratio-change glyph labels now use contrasting text rather than always white.

Rebuild `web/dist/` before building Rust, and run the embedded browser checks as described above. The integrated Pi smoke test checks palette changes and persistence as well as chart navigation.

## Embeddable session view

`npm --prefix web run build:embed` builds `web/src/embed.ts` into the self-contained ES module `integrations/bb/vendor/highwater-embed.js`. The module and its hand-written declaration file are tracked, so consumers do not need Svelte build tools. It is separate from the Rust server's embedded frontend in `web/dist/`.

`mountHighwater({ target, loadAnalysis, preferencesKey, theme })` attaches a shadow root and returns `refresh()`, `setTheme()` and `destroy()`. `loadAnalysis(signal, etag)` supplies an analysis or a not-modified result; it should honour cancellation. The module validates and indexes the payload. The caller starts refreshes; the view does not poll. Call `destroy()` when removing the view. A destroyed target can be mounted again, including after a React development-mode effect cleanup.

Display preferences use the supplied storage key. Theme changes update only the palette store and the target element, not the host page, system setting or `highwater.theme.v1`. Multiple views in one module follow the same palette. The standalone page remains responsible for its own theme-controller lifecycle and URL updates. Catalogue references used in standalone view links remain separate from native IDs in analysis payloads.

`scripts/check-embed.sh` rebuilds the module and checks that its bytes match the tracked version. The normal check runs it without bb dependencies or build tools. Rebuild and include the vendor module whenever the shared view changes. `web/src/embed.test.ts` and `web/tests/browser/embed.spec.ts` exercise the built module, including focus, narrow layouts, palettes, two views and live replacements. The browser fixture in `web/tests/embed.html` is a test consumer, not another standalone entry point.

## bb host package

`integrations/bb/` is an independent package with its own lockfile and development dependencies. It contains the embeddable vendor module, host entry and server entry. The server resolves thread identities, serves analyses and summaries, and publishes update signals; the app entry adds a Context action tab. The app also registers a Context card row and a narrow-pane segment, using the same scheduler and the summary RPC. See [its development guide](../integrations/bb/README.md) for the implemented behaviour and limits.

`scripts/check-bb-plugin.sh` installs the frontend dependencies, checks the vendor module, builds debug and release Highwater binaries, installs the plugin's dependencies, checks formatting and types, runs unit, server contract, UI slot, scheduler and real-binary host/server round-trip tests, then builds the plugin with its pinned bb toolchain. Tests create only disposable fixtures under the repository's ignored `target/` directory. The ordinary repository check does not require bb tooling; `--full` runs this additional script, skipping the frontend install and vendor module check that `check.sh` has already done. CI runs it on Linux as part of the full check, and in a separate job on macOS.

For a focused iteration after dependencies and binaries exist, run `npm --prefix integrations/bb run check`, `npm --prefix integrations/bb test` and `npm --prefix integrations/bb run build`. `bb plugin types integrations/bb --check` checks the SDK pin against a running bb installation. The plugin has no CLI command, agent tool or injected skill. `npm --prefix integrations/bb run test:release` is an explicit network acceptance suite: it downloads and verifies all pinned platform archives, then starts the native binary with an empty PATH and reuses it offline. Ordinary tests and full checks do not require release downloads.

## Releases

`.github/workflows/release.yml` builds release archives for macOS, Linux and Windows. Pushing a tag such as `v0.1.0` checks that the tag matches `Cargo.toml` and the plugin package version, and that the binary pin is valid and not newer than the plugin. The workflow checks the notices before building and packaging each binary with the README, licence, changelog and `THIRD_PARTY_NOTICES.md`. It creates a draft GitHub release with the archives and a `SHA256SUMS` file. Write the release notes and publish it by hand. Running the workflow by hand from the Actions tab builds the archives without creating a release.

When release dependencies, embedded data or adapted code change, regenerate [the release notices](../THIRD_PARTY_NOTICES.md) from the repository root:

```bash
scripts/npm-install.sh web
python3 scripts/generate-third-party-notices.py
```

The generator uses Cargo's locked dependency graph for every release target and runs a production Vite build in memory to identify the npm packages that contribute to the browser bundle. It needs Cargo, Node and Python on PATH and may download missing locked crates. Review the licence and attribution files for new dependencies, including vendored code and data. Update the generator's explicit sources when bundled data, adapted code or the release target matrix changes. Both `scripts/check.sh` and the release workflow verify the committed notices with `--check`.

The crate and plugin versions are bumped together. A Highwater release is followed by a plugin release of the same version:

1. On a clean checkout of the commit to tag, run `scripts/check-release.sh`. It runs `integrations/bb/scripts/check-bb-release.py` and `scripts/check.sh --full`. It fails if the full check changes the tracked files in `web/dist/` or the embed module, since the release ships the committed versions. It then runs the release acceptance suite. Finally, it installs only the plugin's runtime dependencies in a temporary folder and checks that each one loads. `cargo` must be on PATH. Then tag `vX.Y.Z` and publish the release as above. At this tag the plugin still pins the previous release.
2. From the repository root, run `python3 integrations/bb/scripts/pin-bb-binary-release.py X.Y.Z`. The script replaces the previous pin and saves the release archives under `target/bb-release-pins/X.Y.Z/`. The macOS and Linux archives are named `highwater-X.Y.Z-<target>.tar.gz`, and the Windows archive is named `highwater-X.Y.Z-x86_64-pc-windows-msvc.zip`.

   Before accepting the pin, review the release provenance, archive digests, executable hashes and licence. Open each saved archive and read `THIRD_PARTY_NOTICES.md` inside its top-level `highwater-X.Y.Z-<target>/` directory. You can extract the archive and open the Markdown file, or print it directly as shown below for macOS arm64 and Windows x64. Replace `X.Y.Z` with the release version and use the target from the archive name.

   ```bash
   tar -xOzf target/bb-release-pins/X.Y.Z/highwater-X.Y.Z-aarch64-apple-darwin.tar.gz highwater-X.Y.Z-aarch64-apple-darwin/THIRD_PARTY_NOTICES.md
   unzip -p target/bb-release-pins/X.Y.Z/highwater-X.Y.Z-x86_64-pc-windows-msvc.zip highwater-X.Y.Z-x86_64-pc-windows-msvc/THIRD_PARTY_NOTICES.md
   ```

   Check that the licences and attributions cover the components bundled in that release. The pinning script and bb provisioning both accept older archives published before the notices file was introduced. Confirm the release predates the file before accepting an archive without it.
3. Commit only `integrations/bb/host/binary-release.json`, and tag that commit `bb/vX.Y.Z`. The bb marketplace finds plugin releases by tags named after the plugin's directory (`bb` for `integrations/bb`, listed in `.bb/plugins.json`), so its Highwater listing installs only `bb/vX.Y.Z` tags. Releases up to 0.8.0 were tagged `bb-plugin-vX.Y.Z`; do not create those tags any more. Pushing the tag runs `.github/workflows/bb-plugin-release.yml`, which checks that the tag matches the plugin version, that the pin is the same version, and that the commit differs from `vX.Y.Z` only in the pin file, so the plugin's UI and binary come from the same source. Make the pin commit on `vX.Y.Z` itself: merge other work into `main` only after it.

A draft release is not linked to its tag until it is published, so it appears as `untagged-…` and `gh release view vX.Y.Z` cannot find it; list releases with `gh api repos/nickcox/highwater/releases` instead. When editing a draft through the API, send `tag_name` with the change: an edit without it can publish the release under the `untagged-…` name. Before publishing, check that the release's tag is `vX.Y.Z`. If a release was published under the wrong tag, set its `tag_name` to `vX.Y.Z` and delete the `untagged-…` tag that publishing created.

Runtime code never fetches checksums to establish trust. The existing release executables are not Developer ID signed or notarised; the plugin does not change OS security settings. Its MIT licence is retained beside the cached executable, with npm dependency notices in `integrations/bb/THIRD_PARTY_NOTICES.md`.

The remote Git install must be checked after the plugin tag is published, using a clean bb. Install it from the marketplace with `bb plugin install highwater` once the marketplace lists the new version (it checks for new tags every 30 minutes), and from GitHub with `bb plugin install 'git:https://github.com/nickcox/highwater.git@^1.0' --tag-prefix bb/ --plugin highwater`. For existing installations, see [range updates and migration from `bb-plugin-`](../integrations/bb/README.md#installation-and-upgrades). Local builds cannot establish that unpublished installation path. Do not tag, push, publish a release or submit a marketplace entry without the maintainer's approval.

Publishing a release runs `.github/workflows/homebrew.yml`, which asks the [Homebrew tap](https://github.com/nickcox/homebrew-highwater) to open a pull request updating its formula. It needs a `HOMEBREW_TAP_DISPATCH_TOKEN` secret, a fine-grained personal access token with read and write access to the tap's contents; without it, the workflow only logs a warning. If the tap's update fails, correct the release first, then run the tap's `update-formula.yml` workflow by hand: without a tag, it uses the latest release. Re-running the failed run would send the same tag again.

## Price data

The price data for cost estimates is generated, not edited by hand; [data/prices/README.md](../data/prices/README.md) explains how to update it. `scripts/check.sh` runs the generator's tests with `python3 -m unittest discover -s scripts/tests`.

### Nightly model prices

[Model prices](../.github/workflows/prices.yml) runs in `nickcox/highwater` at 3:17 am Sydney time, including daylight saving. GitHub can delay or drop scheduled runs and disables schedules in public repositories after 60 days without activity. To catch up, use **Actions → Model prices → Run workflow** on `main`, the expected default branch. Start a new run rather than rerunning only a failed job. The two triggers share a concurrency group. A pending run can be replaced, but an active run is not cancelled.

**Setup.** Enable Actions, the workflow on `main`, GitHub-hosted Ubuntu runners, the official checkout, Node and artifact actions, and draft pull requests. Keep the default token permissions restricted. Under **Settings → Actions → General → Workflow permissions**, enable **Allow GitHub Actions to create and approve pull requests**. The workflow never approves or merges. Reserve `automation/update-model-prices` for this workflow. Branch rules must permit it to create that ref and replace its history with a lease. Keep `main` protected with human review and required checks. Do not add a PAT, App or `actions: write`. A maintainer must verify these settings, the schedule, branch rules and actual CI approval behaviour on GitHub.

**Generation.** A read-only job checks the base, takes the full public histories of `anomalyco/models.dev` (`dev`) and `wakamex/model-prices` (default branch) without checking them out, and runs the [offline refresh](../data/prices/README.md#updating). The job runs `scripts/check.sh --full` for changed data. More than 25 IDs losing coverage blocks publication. An unchanged result needs no build. A separate runner validates the single JSON candidate against the run, base, independently passed pins and digest, generated file rules and recomputed price comparison. Only the publication job has write permissions. It builds a single commit directly on the base without checking out the proposed branch.

**Review.** Download `price-report-<attempt>` from the linked run. Read `price-refresh.json` as untrusted data, not Markdown or commands. Compare the base and both full source revisions with the draft. Follow the reproduction command in the draft or run summary in a clean checkout at that base, with the locked dependencies and full clones described in the [price instructions](../data/prices/README.md#updating). Check the effective changes, losses, unsupported conditions, version, digest and fixtures. The refresh report describes generation only. If `scripts/check.sh --full` fails, nothing is published. Download `untrusted-price-check-<attempt>` from the failed run within two days. Read the last 2 MiB of check output as untrusted plain text, not as commands or Markdown.

The [GitHub token rules](https://docs.github.com/en/actions/concepts/security/github_token#when-github_token-triggers-workflow-runs) mean that the bot's push does not trigger push CI. Opening, synchronising or reopening a PR with that token requires a maintainer with write access to select **Approve workflows to run** for Checks and Nix. Repeat after updates. This is separate from reviewing and approving the PR. Marking it ready does not start CI. [Manual dispatch does not satisfy required PR checks](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks#checks-from-some-workflow-jobs-are-not-evaluated). Require successful checks on the latest proposed merge, `scripts/check.sh --full` on the branch and human review before merging manually.

**Pause and recovery.** On the same base, new source revisions with equivalent effective prices do not replace a draft. A new base requires regeneration. Mark the PR ready to pause updates, including automatic closure. Return it to draft to resume. Do not edit the title, body or branch. If prices revert to the base, the bot closes only its verified draft. It can reuse an unchanged branch after a merge or its own closure. A human closure pauses new proposals until a maintainer verifies and removes the old branch and starts a new manual run.

GitHub cannot update a ref and PR atomically. The workflow checks the current base, branch and PR before mutations and verifies the result. A concurrent change or API failure can leave a branch without a PR or a new head with an old description. Do not merge it. Stop concurrent edits, compare the run, branch history and head recorded in the PR body, and preserve any human work separately. For a stale base with no partial publication, dispatch again. For an orphaned bot branch, verify ownership before deleting it. For an inconsistent draft, close it and remove only a verified disposable branch, then dispatch again. A foreign PR, human edit to the ownership marker or ambiguous history may still block automation: investigate and resolve ownership before resuming, never force an overwrite. If necessary, use the local review process on a separate branch.

## Benchmarks

Build the release binary first.

- `scripts/benchmark-context-river.sh large` generates a large Pi session, reports median cold and warm request times, response size and peak memory, then removes the session.
- `python3 scripts/benchmark-opencode.py --full` creates synthetic SQLite data only, reports the time and sampled server memory until all catalogue figures are published, and checks conditional requests, uncached responses larger than the cache, checkpoints, concurrent reads and 200 WAL commits, then removes the database. Use `--figures-only` to stop after catalogue figures are published. Use `--mixed` to time catalogue figures on a mixed-layout database with large prompts and tool outputs.
- `python3 scripts/benchmark-claude-code.py` generates a synthetic transcript as large as the largest seen locally, reports cold, cached and conditional request times and peak sampled server memory, then removes it.

To try OpenCode support against a real database, run `node scripts/accept-opencode-readonly.mjs /path/to/opencode.db`. It opens the database through the read-only server and checks one representative session, without taking screenshots or traces, printing transcripts, or writing to the database.

The embed accepts optional `resolveThreadLabels(threadIds, signal)` and `openThread(threadId)` callbacks. Resolved mentions show titles in quotation marks; without a resolver the viewer keeps the original IDs. The lookup cache lasts for one mount.

## Local tokeniser benchmark

The [benchmark design](../tools/tokenizer-bench/DESIGN.md) describes the experiment, not completed accuracy findings. The tooling does not change production estimates. Ordinary `scripts/check.sh` already discovers the lightweight Python roster, statistics and synthetic worker tests; `cargo test` runs the Rust fixture tests. Neither needs private logs, candidate downloads or a newer Rust toolchain than Highwater's. The Python benchmark CLI needs Python 3.11+ and a Unix host. Candidate runtime isolation is mandatory. It was exercised on macOS with `sandbox-exec`. A Linux runtime path uses `bwrap`, user namespaces and individual loader/library mounts, but has not been validated. Linux candidate preparation fails closed. Importing an existing corpus, a baseline-only run and reporting do not launch candidates; fresh exports that need SQLite still require the separate filesystem sandbox described below.

### Opt-in public integration test

Build the Highwater test executable and use the exact path Cargo prints on the `Executable unittests src/main.rs` line. This is the **binary** test target, not a library. Build the candidate worker separately in a clean environment with no credentials or session access. Follow the [worker build instructions](../tools/tokenizer-bench/README.md); once dependencies are present in a dedicated cache, use offline release builds. The main worker needs an installed Rust 1.99 toolchain; CortexKit is not needed for this test. From the repository root, with `$exporter` set to the printed executable path:

```powershell
cargo +1.97.0 test --locked --offline --bin highwater --no-run
# Set $exporter to the executable path printed by Cargo before running these commands.
$env:HIGHWATER_TOKENIZER_BENCH_TEST_EXPORTER = (Resolve-Path $exporter).Path
python3 -B -m unittest discover -s scripts/tests -p 'test_tokenizer_bench*.py' -v
Remove-Item Env:HIGHWATER_TOKENIZER_BENCH_TEST_EXPORTER
python3 -B scripts/tests/tokenizer_bench_e2e.py --exporter-test-bin $exporter --worker tools/tokenizer-bench/target/release/tokenizer-bench-worker
```

The environment variable enables two synthetic CLI regression tests against the real prebuilt exporter. They cover selected Pi file and directory aliases, unselected parent references, and distinct invalid model labels with duplicate prompt text. Ordinary checks skip these two tests when the variable is unset; they still run the lightweight tests. The CLI regression tests do not need a candidate executable.

The end-to-end test generates seven synthetic Pi sessions and checks 68 cases and 272 result rows. It runs the real exporter and BLAKE3 verifier, and launches network-denied workers from a fixture-only bundle using the current `minimal-system-files-v2` preparation manifest. It checks that a fork whose parent was selected through an alias stays with its parent, that copied histories stay together, that shared later boilerplate alone does not join request sessions, and that parity text is deduplicated. It also checks source exclusions, baseline identity, strict output and parity reporting, and rejection of count-preserving corpus tampering. Reports must be byte-identical after removing source files, corpus and the prepared worker. Changes to result family or provenance and missing result rows must still be rejected. The test does not use `prepare` to fetch dependencies, run builds, read user sessions or use optional model assets. Missing binaries or runtime isolation fail this opt-in test; it is not part of normal discovery.

### Prepare and run locally

The [independent review](../tools/tokenizer-bench/TASKS.md#task-6-independent-review-and-acceptance) found no blockers for an explicitly authorised macOS test with a bounded selection of session files. Private-corpus runs require an explicit, bounded source selection and user authorisation; review readiness is not itself authorisation. Prepare workers *before* exporting content. `prepare` currently requires macOS `sandbox-exec` and Apple Command Line Tools. It stages declared inputs in a separate sandbox with a clean home and Cargo cache, limited system file access and explicit SDK and compiler dependencies. This stage may fetch locked dependencies; it does not install Rust toolchains. Linux `prepare` does not build anything. Older prepared manifests are rejected; prepare again into a new directory rather than relabelling them. The separate candidate workspaces need Rust 1.99 for the main worker and at least 1.91 for CortexKit. Highwater needs Rust 1.97. The [27-profile catalogue](../tools/tokenizer-bench/catalogue.json) selects six defaults: OpenAI automatic, GPT-6 with assumed `o200k_base`, tokwc and CortexKit Claude automatic, Gemini with an assumed Gemma 4 vocabulary, and the tokenx generic heuristic. Other forced profiles are opt-in diagnostics. Optional Hugging Face support needs reviewed, pinned local files, not a download or a Muse alias.

Example with two candidates and a bounded explicit source selection, using an already built `$exporter`:

```powershell
python3 scripts/compare-tokenizers.py prepare --output target/tokenizer-bench/workers-001 --candidate tiktoken-openai-auto --candidate tokenx-generic
python3 scripts/compare-tokenizers.py inventory --output target/tokenizer-bench/run-001 --exporter-test-bin $exporter --source-roots target/tokenizer-bench/roots.json --max-sessions 20 --seed 1 --prepared target/tokenizer-bench/workers-001
python3 scripts/compare-tokenizers.py run --manifest target/tokenizer-bench/run-001/manifest.json
python3 scripts/compare-tokenizers.py report --run target/tokenizer-bench/run-001
```

`roots.json` maps agent IDs to arrays of paths. Paths may be absolute or relative to the JSON file; for a public fixture example, put `{"pi":["../../fixtures/pi"]}` in the example file. Omit `--source-roots` only to opt into default local discovery. Supported IDs are `pi` (including bb Pi bridge discovery), `claude-code`, `codex` (including compressed archives supported by the reader), `opencode` (SQLite), `copilot` and `vscode-copilot` (session files and supported trace databases). Discovery and reconstruction reuse production readers; not all external schemas, routes or historical context are recognised. Selected missing sources and snapshot failures are counted. The session limit is not a byte or time bound: SQLite backup can run before session sampling. The trusted SQLite helper backs up committed SQLite and WAL state with writes confined to private scratch space. A database is excluded if its source or sidecars are unsafe or if SQLite cannot open it without source writes. The helper was validated on macOS; its Linux `bwrap` path was not. For VS Code, select a directory containing both the transcript and its trace database, or explicitly select both paths. A single transcript never grants access to a sibling trace database, and a trace link escaping the authorised selection is excluded. Files are copied from stable complete prefixes. Sources are not captured simultaneously, and VS Code files and trace data are not one transaction. The export manifest lists the resource bounds and exclusions.

Leave off `--prepared` for baseline-only results. Use `--corpus-dir` to import `corpus.jsonl` and its matching `export-manifest.json`; `--exporter-test-bin` is still mandatory. The trusted prebuilt test binary verifies the exact corpus BLAKE3 for both fresh exports and imports, without Cargo or provider credentials. The export must use `session-fork-copied-history-v3`, and the run must use `session-fork-copied-history-components-v3`. A schema version of `1` alone is not sufficient. Exports and runs using lineage or split policy **v2** are incompatible; do not edit their version markers. Regenerating from source requires separate authorisation. The run manifest records the verified digest and the verifier binary SHA-256. Candidate execution denies network access and does not inherit credentials. A run will not rebuild workers or refresh a frozen corpus; create a new directory to change inputs. Keep source selection files, exported text, keys and all outputs under the ignored `target/tokenizer-bench/`; put local model assets and the local catalogue only in the ignored paths listed in the worker instructions. Do not force-add them. Run directories are private (`0700`) and files are owner-only. Aggregates omit text, paths and individual case IDs, but do include model and route labels and coverage. Review them before sharing.

`report` verifies the frozen manifest checksum, the complete case × candidate matrix, case metadata and order, scoring policies, the exact baseline family/profile/method/fallback per case, and worker family/provenance allowlists. It reports frozen source exclusion counts and distinguishes successful baseline character fallback from tokeniser counts. It writes `report.json`, `report.csv` and `report.md` without corpus text, binaries, assets or live sources. The checks do not recompute counts, prove a worker chose the right allowlisted mapping or authenticate results against a malicious local edit. Keep `manifest.json`, `manifest.sha256` and `results.jsonl` together for report-only use. Create a new run from a compatible export if an older run is rejected. Unsupported cases and errors are retained in coverage, not replaced with zero counts.

### Interpret coverage before scores

**Evidence policy is separate from grouping.** New exports require `provider-usage-and-composition-v3` in the exporter configuration and retain the existing v3 grouping and split policies. The export, run, cases and results record the evidence revision. Cases and results also record bucket availability, call outcome, output accounting and reasoning state. The report verifies this metadata against the frozen roster. Compatible older v3-grouped runs remain readable under `provider-usage-legacy-v1` or `provider-usage-and-composition-v2`; their scores are not reinterpreted and a report cannot combine policies. V2 blocked-output metadata may contain a reasoning-adjusted bucket instead of the raw recorded bucket, and v2 growth scores predate the attachment and mixed-omission checks.

- In usage trials, **numeric reference** means a valid recorded bucket or, for growth, a valid consecutive pair of input totals. **Composition eligible** means the recorded content passes the trial's comparison rules, before selecting a split. An ineligible case can still have a numeric reference. Only eligible held-out cases with successful counts enter scores, and paired comparisons use shared cases. Placeholders are not zeros. The report keeps diagnostics with different comparison caveats in separate strata.
- **Growth** allows the estimate to omit unmeasured content that stayed unchanged across both calls, such as retained reasoning, only in labelled diagnostics that assume the content contributes the same token count to both calls. Known unmeasured additions remain excluded. If a Claude Code transcript flags unrendered attachments, growth is not scored because their request boundaries are unknown; otherwise valid deltas still count towards reference availability. Retained reasoning and other unmeasured payloads are labelled independently, including when both occur in one item. **Whole context** may omit known reasoning on Pi and label the omission; these are content-only residuals, not isolated tokeniser errors. Settings, hidden context and framing remain confounds. Neither trial uses target-derived residuals or placeholder sizes. Predicting retained reasoning from prior output usage is deferred because the re-input cost is unverified.
- **Output** retains the raw recorded bucket for coverage when the reply is missing, nonplain or otherwise unqualified. On a matched visible plain-text reply with a suitable stop and no recorded tools or unsupported output, the report can use the recorded output count for comparison if that count excludes reasoning or includes reasoning explicitly recorded as zero. A bounded subtraction of independently recorded reasoning from an inclusive bucket is a separate diagnostic. The remainder is not proof of an exact visible-text count.
- The strict recorded-output subset uses Pi records labelled OpenAI Chat Completions on enumerated GPT-4o and GPT-4o mini IDs, with a recorded plain-text reply, explicit zero reasoning and a known normal stop. This is route-inferred usage evidence, not an independently verified exact text count. Pi does not establish endpoint identity, provider-side aggregation, unrecorded output details or framing. Actual strict coverage may be zero. Growth and whole-context usage comparisons remain diagnostic.
- Text parity in corpus runs compares with pinned tiktoken counts on the published `o200k_base` mapping for those GPT-4o routes. This is not an independent vendor oracle or a token-ID comparison. The worker workspace has a separate small public Cookbook golden test of counts and token IDs. There is no integrated independent provider-fixture suite for this benchmark yet.
- Mapping confidence and reference evidence are separate. Generic and explicitly assumed mappings can be compared with strict recorded references if available. Successful forced diagnostic profiles still report their counts, but do not enter primary comparisons. Workers count the fixed content projection, not their own provider request rendering.
- The v3 split keeps sessions, known fork lineage and copied-history groups together for evaluation and bootstrap resampling. Explicitly selected Pi file and directory aliases can link a fork to an admitted parent. Unselected aliases do not authorise a new read or a link to their target; forks naming the same absent parent path can still group. Shared projected text alone does not join request groups in the runner. The exporter still treats identical opening user text as a conservative copied-history signal, so unrelated sessions can still group. Parity text remains deduplicated. Invalid target labels are redacted and block scoring, but valid usage references remain as unverified coverage. Their parity rows contain no text. If calibration is added, remove evaluation-matching texts from development fitting inputs. Never split known relatives to reach a sample threshold. Inspect `groups`, `components`, `largestComponentGroups` and `evaluationComponents`; the real distribution is unmeasured.
- The report scores held-out groups, pairs on common cases, and uses 2,000 group-bootstrap rounds. Fewer than 10 independent groups or 200 eligible cases is exploratory. The report never recommends promotion. Calibration, anchored drift, compaction and multimodal accuracy, project-held-out checks, upstream Python ctok, full throughput and memory measurement, and optional real model assets are deferred.
