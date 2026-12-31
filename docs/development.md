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

Before merging into `main`, run `scripts/check.sh --full` on the branch and require it to pass. The Highwater release script runs `--full` for you. Only a [verified bb pin](#check-each-release-commit) may use focused checks instead.

`--full` includes the standard checks. After installing the frontend dependencies, `scripts/check.sh` builds the frontend and starts the release build in the background. The Rust checks and contract check run in order in one group, while the embed, notices and frontend checks run in another. With `--skip-rust-checks`, the Rust group runs only the contract check.

Three Python processes start alongside the Rust checks. Each discovers `scripts/tests`, sorts the tests by ID and runs every third test from a different starting point. Discovery must find at least one test overall, but individual groups can be empty. To rerun one group, use `python3 scripts/check-python.py 1` (or `2` or `3`).

With `--full`, the frontend group installs Chromium and runs the mocked browser tests after the frontend checks. When the frontend and Rust groups pass, the debug browser smoke test can start without waiting for the release build or Python tests. Once the debug smoke test and release build pass, the bb plugin checks and then the release browser smoke test run without waiting for Python. The script waits for all Python groups even if another check fails. Benchmarks run only after all checks pass.

The frontend output stays live. The Rust group, release build and each Python group print their output separately, one group at a time. Each `[check]` line reports elapsed time for one step; times from overlapping groups do not add up to the total run time.

The checks install npm dependencies with `scripts/npm-install.sh`, which runs `npm ci` in CI and `npm install` locally, so an unchanged folder is not reinstalled. They build the frontend with `scripts/build-web.sh`, which replaces only the `web/dist/` files whose contents changed, so an unchanged frontend does not make Cargo rebuild the release binary.

`.github/workflows/check.yml` runs on GitHub Actions for every branch push and pull request, but not for tag pushes, because a tag points at a commit already checked on its branch. It runs the Rust checks on 1.97 and stable, and `scripts/check.sh --full --skip-rust-checks` on Node 24. It also runs the Rust tests on Windows, and the Rust tests and `scripts/check-bb-plugin.sh` on macOS. `.github/workflows/nix.yml` runs when the flake, a package source or the workflow itself changes. It always builds on Linux and also builds on macOS unless [Intel mode](#choosing-a-macos-host) is selected. Its path list must match the fileset in `flake.nix`.

**Contract check.** `check-contract.sh` runs a test-only Rust exporter that uses the production parser, analyser and serialiser, then passes its 138 fresh outputs to the frontend's production `indexAnalysis` validator. The cases cover every tokenisation policy, profile IDs, exposure and economics coverage, summaries at the end of a session, per-call timing and its sources, the largest safe numbers, and totals that exceed them. Controlled estimates go through the same production stages without needing huge test inputs, and invalid inputs must be rejected in Rust before they are exported. The temporary export folder is always removed, and the contract tests fail, rather than skip, when the exports are missing. They have their own Vitest config, so the normal frontend tests never depend on generated files.

**TypeScript.** Both projects use TypeScript 7. The web project needs `@sveltejs/ts-content-mapper` in `tsconfig.json` so TypeScript checks `.svelte` files. TypeScript 7 support in `svelte-check` 4.8.2 is experimental.

**Formatting.** Prettier is configured in `web/.prettierrc.json` for Svelte and TypeScript source, tests and the root TypeScript configs, leaving out the generated `web/dist/`. Run `npm --prefix web run format` to apply it and `npm --prefix web run format:check` to check it.

**Browser tests.** The browser tests use Playwright with Chromium and mocked API responses. Install the browser once with `npm --prefix web run test:browser:install`. Tests run in parallel, including tests in the same file, so each test must set up its own page and data. A file whose tests change a shared fixture, such as the integrated OpenCode and Claude Code tests, sets `test.describe.configure({ mode: 'default' })` to run them one at a time. A run that takes longer than ten minutes in total fails. To save desktop and narrow screenshots outside the repository, set `HIGHWATER_BASELINE_SCREENSHOTS=/tmp/highwater-browser-baseline` when running `npm --prefix web run test:browser`.

The full check runs `python3 scripts/browser-smoke.py all` once per build profile. Each source has its own server, port and temporary fixtures, so Playwright can run the suites together. To check one source, use the scripts below. Each uses the debug binary by default, or the release binary when `HIGHWATER_BROWSER_BUILD_PROFILE=release` is set:

- `scripts/browser-smoke-integrated.sh` uses a generated synthetic Pi session, and also checks its cache track and Composition at a pinned call.
- `scripts/browser-smoke-opencode-integrated.sh` generates a separate SQLite database and Pi session, and checks mixed discovery, filtering, OpenCode coverage and cost labels, view links, Composition, refresh after a WAL write, and the narrow layout.
- `scripts/browser-smoke-claude-code-integrated.sh` copies `fixtures/claude-code/projects` to a temporary folder. It checks the Claude Code filter, subagent labels, the coverage notice, the River, Composition, a `304` response, a live append and the narrow layout. It checks that the header explains the API estimate, Session details does not repeat the cost and the session table shows the same amount.
- `scripts/browser-smoke-vscode-copilot-integrated.sh` copies `fixtures/vscode-copilot/User` to a temporary folder, builds its trace database from `fixtures/vscode-copilot/traces.sql`, and checks the VS Code Copilot Chat catalogue and filter, calls with and without trace records (timing, recorded cost, coverage note), a Claude call's cache policy and a `304`.
- `python3 scripts/browser-smoke.py home` generates Pi and Claude Code sessions with `scripts/generate-home-fixtures.py`, serves them in Australia/Sydney and compares Home's figures, coverage, parent and child rows and daylight saving dates with values worked out by hand, in a browser set to another time zone. It is skipped on Windows, where the server ignores `TZ`, and on Linux it needs the system time zone files (usually the `tzdata` package).

### Choosing a macOS host

Set the repository Actions variable `MACOS_HOST` to `intel` for `macos-26-intel` or `arm64` for `macos-latest`. The comparison is case-insensitive. An unset or invalid value selects `macos-latest`. If the selected runner is unavailable, GitHub does not automatically switch architectures.

Checks runs the Rust and bb tests natively on the selected host. Release builds both `x86_64-apple-darwin` and `aarch64-apple-darwin` on that host architecture. Nix includes `macos-latest` in ARM64 mode and omits macOS from the matrix in Intel mode because the pinned nixpkgs does not support Intel Macs.

Changing the variable does not start a run. Check a fresh branch push for native tests, or start a fresh manual Release run on a branch for packaging. The `macos_host` choice defaults to `auto` (use `MACOS_HOST`); `arm64` or `intel` overrides it for that manual Release run only, without affecting Checks or Nix. Verify the commit SHA and look for `ARM64` or `X64` in **Log macOS host architecture**. Both Darwin job names still show `macos-latest`. Confirm both archives uploaded and the `release` job was skipped. Only a `v*` tag push can create a draft, not a manual run against a tag.

## Dependency updates

[Dependency report](../.github/workflows/dependencies.yml) runs on Mondays at 04:23 UTC and on request from the Actions tab. Read the run summary for Cargo updates and the installed, wanted and latest npm versions by parent package. The jobs have read-only repository access. They report available updates without failing the build or opening PRs. A failed job means the report may be incomplete.

To reproduce the report, run `cargo update --dry-run --verbose` at the root. In a disposable checkout, run `npm ci --include=dev --ignore-scripts` in each npm project, then `node ../scripts/npm-dependency-report.mjs` from `web` or `node ../../scripts/npm-dependency-report.mjs` from `integrations/bb`. A parent's wanted version may conflict with another parent's requirement or belong to a bundled dependency. Use `npm explain <package>` or `cargo tree -i <crate>` before changing a constraint.

`npm outdated --all` can silently omit packages even when registry requests fail. The report rejects HTTP errors in npm's fetch log and independently checks each direct dependency, including development tools, against the public npm registry's `latest` tag. It fails if an expected update is missing. A tag change between requests can also cause a failure, so retry before investigating. Transitive coverage depends on npm's output and log format. A transitive version resolution failure (`ETARGET`) without an HTTP error can still go unnoticed. Uninstalled optional packages are not reported.

Current exceptions:

- Keep `@types/node` on 24 in both projects to check against the oldest supported Node major.
- Keep Hono on 4.13.28 while `@get-bb/plugin-sdk` 0.6.329 requires `^4.11.9` and `bb-app` 0.52.0 requires `^4.13.23`. The latter also pins its own `better-sqlite3` 13.0.3 and npm 11.21.2. `npm audit` reported 4 high and 20 moderate findings in the development dependency tree, including indirect findings. The underlying advisories affect npm's bundled `tar` and `promzard` (high) and `glob`, `minimatch` and `postcss-selector-parser` (moderate). When updating `bb-app`, run `npm audit --json` and `npm audit --omit=dev` in `integrations/bb`. Check the affected paths under `node_modules/npm/node_modules/` and confirm the production audit still reports no findings. Update the toolchain rather than overriding its bundled packages.
- `cortexkit-tokens` 0.2.1 requires exactly `unicode-normalization` 0.1.24, `unicode-properties` 0.1.3 and `unicode-script` 0.5.7. Axum pins `matchit` 0.8.4. Review tokeniser profile versions, vocabulary files and the notice generator's licence revision when updating tokenisers.

After updates, rebuild the embed and regenerate the release notices as described under Releases. With both npm projects installed, run `python3 integrations/bb/scripts/generate-bb-notices.py` and then `scripts/check.sh --full`. The full check verifies the bb notices after installing the plugin dependencies. Include the rebuilt `web/dist/` and embed in the change.

## Highwater logo

`docs/images/logo.svg` is the transparent E6 reference. Keep `integrations/bb/assets/logo.svg` byte-for-byte identical to it and match the inline artwork in `web/src/App.svelte` in both themes. Use the same paths and colours in `web/public/favicon.svg`, but keep its dark rounded square and `0 0 64 64` viewBox. The bb mask (`integrations/bb/assets/icon.svg`) uses a solid wavy H on transparent ground because the dash gaps blur at small sizes. Run `bash scripts/build-web.sh` before rebuilding the Rust binary.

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

`scripts/check-bb-plugin.sh` installs the frontend dependencies, checks the vendor module, builds the release Highwater binary, installs the plugin's dependencies, checks formatting and types, runs unit, server contract, UI slot, scheduler and real-binary host/server round-trip tests, then builds the plugin with its pinned bb toolchain. Tests create only disposable fixtures under the repository's ignored `target/` directory. The ordinary repository check does not require bb tooling; `--full` runs this additional script, skipping the frontend install and vendor module check that `check.sh` has already done. CI runs it on Linux as part of the full check, and in a separate job on macOS.

For a focused iteration after installing dependencies and building the release binary, run `npm --prefix integrations/bb run check`, `npm --prefix integrations/bb test` and `npm --prefix integrations/bb run build`. `bb plugin types integrations/bb --check` checks the SDK pin against a running bb installation. The plugin has no CLI command, agent tool or injected skill. `npm --prefix integrations/bb run test:release` runs the [release acceptance suite](#check-each-release-commit) and needs network access. Ordinary tests and full checks do not require release downloads.

## Releases

`.github/workflows/release.yml` builds release archives for macOS, Linux and Windows. Pushing a tag such as `v0.1.0` checks that the tag matches `Cargo.toml` and the plugin package version, and that the binary pin is valid and not newer than the plugin. The workflow checks the notices before building and packaging each binary with the README, licence, changelog and `THIRD_PARTY_NOTICES.md`. It creates a draft GitHub release with the archives and a `SHA256SUMS` file. Write the release notes and publish it by hand. Running the workflow by hand from the Actions tab builds the archives without creating a release.

### Prepare the Highwater release

Finish and commit all release changes on a branch before running the release checks:

- If **New model prices are available** is open, you can [refresh prices](../data/prices/README.md#updating). Review the report and the diff under `data/prices/` before including the changes. The release check below runs the full check required for a price refresh.
- Set `X.Y.Z` in `Cargo.toml`, the `highwater` entry in `Cargo.lock`, `integrations/bb/package.json` and both the top-level and root package versions in `integrations/bb/package-lock.json`. Finalise the `X.Y.Z` entry in `CHANGELOG.md`. Leave `integrations/bb/host/binary-release.json` pinned to the previous published release.
- Rebuild `web/dist/` and the [embed module](#embeddable-session-view) as needed. Review both sets of third-party notices. To regenerate the plugin notices, install both npm projects and run `python3 integrations/bb/scripts/generate-bb-notices.py`.

When release dependencies, embedded data or adapted code change, regenerate [the release notices](../THIRD_PARTY_NOTICES.md) from the repository root:

```bash
scripts/npm-install.sh web
python3 scripts/generate-third-party-notices.py
```

The generator uses Cargo's locked dependency graph for every release target and runs a production Vite build in memory to identify the npm packages that contribute to the browser bundle. It needs Cargo, Node and Python on PATH and may download missing locked crates. Review the licence and attribution files for new dependencies, including vendored code and data. Update the generator's explicit sources when bundled data, adapted code or the release target matrix changes. Both `scripts/check.sh` and the release workflow verify the committed notices with `--check`.

### Check each release commit

Check the final Highwater commit and the bb pin commit separately. Get the maintainer's approval before pushing a branch, updating `main`, creating or pushing tags, editing or publishing a release, or submitting a marketplace entry.

1. On a local branch other than `main`, record the commit's full SHA with `git rev-parse HEAD` and confirm `git status --short --untracked-files=all` prints nothing.

   **For a bb pin only:** Confirm the [independent archive checks in publication step 2](#publish-highwater-and-release-the-plugin) are complete. The sole parent must be the checked and published `vX.Y.Z` commit. Replace `X.Y.Z` with the release version and verify that `git show -s --format=%P HEAD` prints only the SHA from `git rev-parse 'vX.Y.Z^{commit}'`.

   For that pin, run this command from the repository root to validate the proposed tag and versions and confirm that only `integrations/bb/host/binary-release.json` changed. The script does not check the parent:

   ```bash
   python3 integrations/bb/scripts/check-bb-release.py --plugin-tag bb/vX.Y.Z
   ```
2. Push the release branch for GitHub checks. You can run the local checks while GitHub runs. Only a bb pin verified in step 1 may skip the branch push and its GitHub checks (step 5).
3. Run the local checks from the repository root on a clean checkout of the recorded SHA:

   **Highwater:** Run `scripts/check-release.sh` with `cargo` on PATH. It checks release metadata and runs `scripts/check.sh --full` including Rust checks. It fails if the rebuild changes the committed frontend or embed module. It then runs the release acceptance suite, installs only the plugin's runtime dependencies in a temporary folder and checks that each loads.

   **Verified bb pin only:** Instead of repeating `scripts/check-release.sh` or `scripts/check.sh --full`, install the plugin's locked dependencies (including development dependencies) and run the release acceptance suite against the new pin:

   ```bash
   npm --prefix integrations/bb ci --include=dev &&
     npm --prefix integrations/bb run test:release
   ```

   The suite downloads, verifies and extracts every pinned platform archive. It starts the native binary with no Highwater on `PATH`, then reuses the cached binary offline.
4. After all local checks finish, repeat `git rev-parse HEAD` and `git status --short --untracked-files=all`. Stop if any check failed, the SHA changed or the working tree is no longer clean.
5. For the branch push in step 2, verify the `push` event, release branch and exact SHA in GitHub Actions. Wait for every [Checks](../.github/workflows/check.yml) job. A pull request run may test a merge commit and does not replace the branch run.

   When the [Nix path filter](../.github/workflows/nix.yml) applies, require a successful Linux job and read **Log macOS Nix selection** in that job. The Cargo version changes match the filter; a pin-only change does not. Expect a macOS Nix job unless that run explicitly reports `Intel mode; macOS Nix intentionally omitted`. Only then is macOS Nix not applicable. Never infer Intel mode from a missing job.

   All local checks must pass. Require every applicable GitHub job to pass, with two exceptions for Highwater only:

   - Report failures confined to GitHub's macOS jobs without blocking the release.
   - For a completed GitHub macOS job with conclusion `cancelled`, check GitHub's evidence for that job in the required run on the exact SHA. Proceed only if GitHub confirms that a hosted runner infrastructure problem caused the cancellation. For example, GitHub may report that it could not allocate a hosted runner after repeated attempts or that it cancelled the job because it lost the runner. A general capacity notice or missing logs are not enough. Report the job link and reason. The job remains applicable and did not pass.

   Unexpectedly missing, pending or skipped jobs and all other cancellations, including manual or unexplained ones, block the release.
6. Recheck the SHA and clean status. Confirm the current remote `main` can fast-forward to that SHA. Get the maintainer's approval, then fast-forward `main` to that SHA and push `main`. Keep unrelated changes out of `main` until the plugin pin commit is in `main`.
7. Verify the `main` push and exact SHA in GitHub Actions. Apply the job checks in step 5 even if there was no branch push. Verify Nix selection from the `main` run itself when applicable. **For a bb pin, every applicable job on `main` must pass, including macOS.** Before tagging, verify that remote `main` and `HEAD` still point to the recorded SHA and the working tree is clean.

If a blocking check fails, the checkout changes or a fast-forward is not possible, stop. Fix the problem on the branch. Any change to the candidate, including an amend, rebase, squash or merge commit, requires a fresh run from step 1. Never reuse local or GitHub results from another SHA.

### Publish Highwater and release the plugin

1. With approval, tag the checked Highwater SHA `vX.Y.Z`, push the tag and publish the release as described above. The acceptance suite for this commit tested the previous release.
2. After publication, start a clean local branch at `vX.Y.Z`. From the repository root, run `python3 integrations/bb/scripts/pin-bb-binary-release.py X.Y.Z`. The script replaces the previous pin and saves the release archives under `target/bb-release-pins/X.Y.Z/`. The macOS and Linux archives are named `highwater-X.Y.Z-<target>.tar.gz`, and the Windows archive is named `highwater-X.Y.Z-x86_64-pc-windows-msvc.zip`.

   Independently verify that the published archives came from the Release run for the tagged SHA. Check each archive's contents and compare its licence with `LICENSE` at `vX.Y.Z`. Compare the archive and executable sizes in bytes with the pin and the archive size with GitHub's asset size. Recompute the SHA-256 hashes of the archive, executable and licence and compare them with the pin. Check the archive hash against `SHA256SUMS` and GitHub's asset digest too. Open each saved archive and read `THIRD_PARTY_NOTICES.md` inside its top-level `highwater-X.Y.Z-<target>/` directory. You can extract the archive and open the Markdown file, or print it directly as shown below for macOS arm64 and Windows x64. Replace `X.Y.Z` with the release version and use the target from the archive name.

   ```bash
   tar -xOzf target/bb-release-pins/X.Y.Z/highwater-X.Y.Z-aarch64-apple-darwin.tar.gz highwater-X.Y.Z-aarch64-apple-darwin/THIRD_PARTY_NOTICES.md
   unzip -p target/bb-release-pins/X.Y.Z/highwater-X.Y.Z-x86_64-pc-windows-msvc.zip highwater-X.Y.Z-x86_64-pc-windows-msvc/THIRD_PARTY_NOTICES.md
   ```

   Check that the licences and attributions cover the components bundled in that release. The pinning script checks the archive members before computing the executable and licence digests. It accepts older archives published before the notices file was introduced. The plugin verifies the entire archive against the pin and installs only the executable and licence. Confirm the release predates the file before accepting an archive without it.
3. On that local branch, commit only `integrations/bb/host/binary-release.json`. Follow [the bb pin checks](#check-each-release-commit) for this new SHA, including the checks on `main`.
4. After the pin passes the `main` checks in [release check step 7](#check-each-release-commit), get separate maintainer approval to tag the checked pin commit `bb/vX.Y.Z` and push the tag. The bb marketplace finds plugin releases by tags named after the plugin's directory (`bb` for `integrations/bb`, listed in `.bb/plugins.json`), so its Highwater listing installs only `bb/vX.Y.Z` tags. Releases up to 0.8.0 were tagged `bb-plugin-vX.Y.Z`; do not create those tags any more. Pushing the tag runs `.github/workflows/bb-plugin-release.yml`, which checks that the tag matches the plugin version, that the pin is the same version, and that the commit differs from `vX.Y.Z` only in the pin file, so the plugin's UI and binary come from the same source.

A draft release is not linked to its tag until it is published, so it appears as `untagged-…` and `gh release view vX.Y.Z` cannot find it; list releases with `gh api repos/nickcox/highwater/releases` instead. When editing a draft through the API, send `tag_name` with the change: an edit without it can publish the release under the `untagged-…` name. Before publishing, check that the release's tag is `vX.Y.Z`. If a release was published under the wrong tag, set its `tag_name` to `vX.Y.Z` and delete the `untagged-…` tag that publishing created.

Runtime code never fetches checksums to establish trust. The existing release executables are not Developer ID signed or notarised; the plugin does not change OS security settings. Its MIT licence is retained beside the cached executable, with npm dependency notices in `integrations/bb/THIRD_PARTY_NOTICES.md`.

The remote Git install must be checked after the plugin tag is published, using a clean bb. Install it from the marketplace with `bb plugin install highwater` once the marketplace lists the new version (it checks for new tags every 30 minutes), and from GitHub with `bb plugin install 'git:https://github.com/nickcox/highwater.git@^1.0' --tag-prefix bb/ --plugin highwater`. For existing installations, see [range updates and migration from `bb-plugin-`](../integrations/bb/README.md#installation-and-upgrades). Local builds cannot establish that unpublished installation path. Do not tag, push, publish a release or submit a marketplace entry without the maintainer's approval.

Publishing a release runs `.github/workflows/homebrew.yml`, which asks the [Homebrew tap](https://github.com/nickcox/homebrew-highwater) to open a pull request updating its formula. It needs a `HOMEBREW_TAP_DISPATCH_TOKEN` secret, a fine-grained personal access token with read and write access to the tap's contents; without it, the workflow only logs a warning. If the tap's update fails, correct the release first, then run the tap's `update-formula.yml` workflow by hand: without a tag, it uses the latest release. Re-running the failed run would send the same tag again.

## Price data

The price data for cost estimates is generated, not edited by hand; [data/prices/README.md](../data/prices/README.md) explains how to update it. `scripts/check.sh` includes the generator's tests. To run all script tests sequentially, use `python3 -m unittest discover -s scripts/tests`.

### Nightly model prices

[Model prices](../.github/workflows/prices.yml) runs at 3:17 am Sydney time, including daylight saving, on `main` in `nickcox/highwater`. GitHub can drop scheduled runs and disables schedules after 60 days without repository activity. To run it by hand, select **Actions → Model prices → Run workflow** on `main`. Enable Issues and Actions with GitHub-hosted Ubuntu runners. Keep the default token permissions restricted. The workflow requests only `issues: write`. Only the issue step receives the token. No secrets or pull request permissions are needed.

The check compares `main` with the latest public histories of models.dev and model-prices using the [refresh script](../data/prices/README.md#updating). It does not build Highwater or commit prices. If a source is unavailable, validation fails or more than 25 models lose coverage, the run fails without changing the issue.

GitHub Actions opens **New model prices are available** only for effective changes to the [notable providers](../scripts/price_issue.py) or billing rules. It closes the issue when those match. Other providers appear only as counts. The check updates the body without commenting and ignores changes to the check date alone. Close the issue yourself to decline that set of changes. New source revisions or changes to other providers will not cause another issue. Leave the hidden comment intact: it identifies the changes you declined.

After changing the price importer or amendments, run a [refresh](../data/prices/README.md#updating). Nothing else rebuilds the committed table. The nightly check uses the current importer, so it can find differences even at the same source revisions.

## Benchmarks

Build the release binary first.

- `scripts/benchmark-context-river.sh large` generates a large Pi session, reports median cold and warm request times, response size and peak memory, then removes the session.
- `python3 scripts/benchmark-opencode.py --full` creates synthetic SQLite data only, reports the time and sampled server memory until all catalogue figures are published, and checks conditional requests, uncached responses larger than the cache, checkpoints, concurrent reads and 200 WAL commits, then removes the database. Use `--figures-only` to stop after catalogue figures are published. Use `--mixed` to time catalogue figures on a mixed-layout database with large prompts and tool outputs.
- `python3 scripts/benchmark-claude-code.py` generates a synthetic transcript as large as the largest seen locally, reports cold, cached and conditional request times and peak sampled server memory, then removes it.

To try OpenCode support against a real database, run `node scripts/accept-opencode-readonly.mjs /path/to/opencode.db`. It opens the database through the read-only server and checks one representative session, without taking screenshots or traces, printing transcripts, or writing to the database.

The embed accepts optional `resolveThreadLabels(threadIds, signal)` and `openThread(threadId)` callbacks. Resolved mentions show titles in quotation marks; without a resolver the viewer keeps the original IDs. The lookup cache lasts for one mount.

See [Tokeniser comparison](tokeniser-comparison.md) for the provider counts, results and instructions for testing another tokeniser.
