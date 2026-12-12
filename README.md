# <img src="docs/images/logo.svg" alt="" width="32" height="32"> Highwater

Highwater shows how a coding agent's context window fills up over a session. It reads the session files that Pi, OpenCode, Claude Code, Codex, the Copilot app and CLI, and VS Code Copilot Chat already write. Highwater rebuilds what was in context at every model call and draws each item (messages, tool results, the system prompt, compaction summaries) as a band that you can follow from the call where it appears to the call where it leaves.

![Highwater showing a 1,118-call Claude Code session: the session summary, and the Context River in Item types view as the context grows to 966K tokens, mostly tool results, assistant messages and thinking, before one compaction](docs/images/context-river.png)

- **Context River:** every context item's estimated size at every call, with compactions, the input each call reported, and zoom, pan and keyboard navigation.
- **Composition:** what made up the context at one call, or across the session, as a treemap or a ranked list.
- **Context lifespans:** when each item entered and left the context, searchable and filterable.
- **Cache & cost:** cache reads and writes per call, and each call's cost, recorded or estimated from bundled price data.

Standalone Highwater runs locally: it serves its interface on `127.0.0.1` and reads session files without changing them. The optional bb plugin sends analyses through your bb server to your client, not to another analysis service.

## bb plugin

The [bb plugin](integrations/bb/README.md) adds a live **Context** tab and a compact context summary to Pi, Claude Code and Codex threads. By default, it uses Highwater on the agent machine's PATH if it reports the pinned version or newer. Otherwise it uses a cached copy of the pinned release or downloads and verifies it. No separate installation is required. Cached binaries work offline. See the plugin guide for installation, platform validation and limits.

## Install

Prebuilt binaries for macOS (Apple silicon and Intel), Linux (x86_64 and arm64, glibc 2.35 or newer) and Windows (x86_64) are attached to each [GitHub release](https://github.com/nickcox/highwater/releases). Download the archive for your platform, extract it and put `highwater` (or `highwater.exe`) somewhere on your `PATH`. The macOS binaries are not signed, so if you downloaded the archive with a browser, run `xattr -d com.apple.quarantine highwater` before the first run.

With Homebrew, on macOS or Linux:

```bash
brew install nickcox/highwater/highwater
```

With Nix (flakes enabled):

```bash
nix profile install github:nickcox/highwater
# or run it once without installing:
nix run github:nickcox/highwater
```

With Cargo (Rust 1.97 or newer). The built interface is included in the repository, so Node is not needed:

```bash
cargo install --git https://github.com/nickcox/highwater --locked
```

## Run

```bash
highwater serve
```

Then open the URL it prints. `serve` is the default command, so `highwater` on its own does the same, and so does `highwater` followed by any of `serve`'s options.

Follow the [viewer walkthrough](docs/user-guide.md#getting-started) to open a session and read the Context River.

### What is stored locally

By default, Highwater keeps a SQLite cache of session figures and the text of the prompts you typed, so the viewer can search them. Nothing leaves your machine when you use the standalone viewer. Highwater listens only on `127.0.0.1` and accepts only requests addressed to its own local address.

Highwater keeps one file, `sessions-<hash>.db`, for each set of session locations, in `~/Library/Caches/highwater` on macOS, `%LOCALAPPDATA%\highwater` on Windows, and `$XDG_CACHE_HOME/highwater` on Linux (`~/.cache/highwater` if `XDG_CACHE_HOME` is unset or not an absolute path).

Use `--no-prompt-search` or `HIGHWATER_NO_PROMPT_SEARCH=1` to stop storing and searching typed prompts. `--no-session-figures` also disables prompt search and leaves the cache unopened. To remove existing copies, stop all Highwater servers using the cache and delete the cache files as described in [the user guide](docs/user-guide.md#figures-cache-and-prompt-search). Highwater never changes the original session logs.

### Options

Each location option can be repeated and replaces only that agent's default locations. If no sessions are found, the terminal and viewer list the locations checked and the options for changing them.

| Option | Environment variable | What it does | Default |
| --- | --- | --- | --- |
| `--pi-root <dir>` | | Read Pi sessions from this folder. | [Pi's configured and default folders, including bb's Pi sessions](docs/sources/pi.md#where-sessions-are). |
| `--no-default-sources` | | Read only locations given on the command line. | Search default locations for agents without an explicit location. |
| `--opencode-db <file>` | | Read this OpenCode database. | `opencode.db` and `opencode-stable.db` in `$XDG_DATA_HOME/opencode` (otherwise `~/.local/share/opencode`). |
| `--claude-root <dir>` | | Read Claude Code projects from this folder. | `$CLAUDE_CONFIG_DIR/projects` or `~/.claude/projects`. |
| `--vscode-user-dir <dir>` | | Read VS Code Copilot Chat sessions. Give a `User` folder or its parent. | The [VS Code and VS Code Insiders `User` folders](docs/sources/vscode-copilot.md#where-sessions-are). |
| `--codex-home <dir>` | | Use this Codex home folder, which contains `sessions` and `archived_sessions`. | `$CODEX_HOME` or `~/.codex`. |
| `--copilot-home <dir>` | | Use this Copilot app and CLI home folder, which contains `session-state`. | `$COPILOT_HOME` or `~/.copilot`. |
| `--port <port>` | | Choose the viewer's local port. Use `0` to choose a free one. | `43123` |
| `--tokenization <mode>` | | Choose how to estimate token counts: `auto`, `strict`, `heuristic` or `off`. | `auto` |
| `--no-session-figures` | `HIGHWATER_NO_SESSION_FIGURES` | Skip the session table's figures and turn off prompt search. | Figures and prompt search enabled. |
| `--session-cache <path>` | `HIGHWATER_SESSION_CACHE` | Choose the SQLite file for figures and typed prompts. | [The platform cache location above](#what-is-stored-locally). |
| `--no-session-cache` | `HIGHWATER_NO_SESSION_CACHE` | Compute figures without a cache file. Keep the prompt index in memory if search is enabled. | Use the cache file. |
| `--no-prompt-search` | `HIGHWATER_NO_PROMPT_SEARCH` | Turn off typed prompt indexing and search. | Prompt search enabled. |
| `-h`, `--help` | | Print help. Use `highwater serve --help` for viewer options. | |
| `-V`, `--version` | | Print the version. | |

**Upgrading to 1.0.** Highwater no longer accepts `--session-root A`. To keep discovery limited to the same locations, replace it with `--pi-root A --no-default-sources`. For several folders, repeat `--pi-root` and give `--no-default-sources` once: `--pi-root A --pi-root B --no-default-sources`. Keep any other explicit source options.

If a single non-Pi session reference or a non-Pi `--harness` already limits discovery, just remove `--session-root A` so that agent's default locations still apply. A report with several explicit references uses unrestricted discovery, even if all references name the same agent. Use the replacement above for those reports.

## Token reports

`highwater session list` finds recent sessions by reference, with `--search` for catalogue text. `highwater report` lists where recent sessions in the current repository spent tokens: the large tool results that stayed in context longest, and the commands run again and again. `--json` gives the same report for an agent to read, and `highwater skill install` installs a skill that has Codex, Claude Code or another agent read it and suggest changes, such as narrower commands, a new skill or script, or shorter instructions. See [Token reports](docs/report.md).

## How accurate it is

Session files record how many input tokens each call used, and some record its cost, but none record how those tokens divide between items. Highwater counts each item's tokens locally, with OpenAI's tokenisers, a port of [ctok](https://github.com/sanderland/ctok)'s reconstructed Claude tokenisers, the Gemma 4 vocabulary for Gemini models, or a character estimate, and compares the total with the input each call reported. The **Estimates** indicator rates how closely they match. Some content is not recorded at all, such as the system prompt in Claude Code; Highwater shows that as a separate measured item rather than guessing its contents. [Data semantics](docs/data-semantics.md) explains what is recorded, what is estimated and how missing values are kept apart.

## Documentation

- [User guide](docs/user-guide.md): getting started with the viewer, the Context River, Composition, lifespans and view links.
- [Glossary](docs/glossary.md): the terms used in the viewer and reports.
- [Data semantics](docs/data-semantics.md): tokenisation, cost, the analysis API, and what each number means.
- [Token reports](docs/report.md): `highwater report`, `session list`, `session turns`, `session show` and the `token-efficiency` skill.
- Sources: [Pi](docs/sources/pi.md), [OpenCode](docs/sources/opencode.md), [Claude Code](docs/sources/claude-code.md), [Codex](docs/sources/codex.md), [Copilot app and CLI](docs/sources/copilot.md) and [VS Code Copilot Chat](docs/sources/vscode-copilot.md).
- [Architecture](docs/architecture.md) and [development](docs/development.md): how it is built, and how to change and check it.

## Third-party data

See [Third-party notices](THIRD_PARTY_NOTICES.md) for licences and attributions for code and data included in Highwater release archives.

Highwater includes data from other projects:

- Model prices from [models.dev](https://github.com/sst/models.dev) and corrections from [wakamex/model-prices](https://github.com/wakamex/model-prices), under the MIT licence: see [data/prices](data/prices/README.md).
- Claude tokeniser vocabularies from [ctok](https://github.com/sanderland/ctok), under the MIT licence: see `data/tokenization/LICENSE.ctok`.
- The Gemma 4 tokeniser vocabulary, from [google/gemma-4-12B-it](https://huggingface.co/google/gemma-4-12B-it), under the Apache License 2.0 (`data/tokenization/LICENSE.gemma`), and the `o200k_base` vocabulary, under the MIT licence (`data/tokenization/LICENSE.tiktoken`). Both are built in through the [cortexkit-tokens](https://crates.io/crates/cortexkit-tokens) crate, which repacks them without other changes; its `NOTICE.md` describes the packing.

## Licence

[MIT](LICENSE)
