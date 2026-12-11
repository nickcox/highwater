# <img src="docs/images/logo.svg" alt="" width="32" height="32"> Highwater

Highwater shows how a coding agent's context window fills up over a session. It reads the session files that Pi, OpenCode, Claude Code, Codex, the Copilot app and CLI, and VS Code Copilot Chat already write. Highwater rebuilds what was in context at every model call and draws each item (messages, tool results, the system prompt, compaction summaries) as a band that you can follow from the call where it appears to the call where it leaves.

![Highwater showing a 1,118-call Claude Code session: the session summary, and the Context River in Item types view as the context grows to 966K tokens, mostly tool results, assistant messages and thinking, before one compaction](docs/images/context-river.png)

- **Context River:** every context item's estimated size at every call, with compactions, the input each call reported, and zoom, pan and keyboard navigation.
- **Composition:** what made up the context at one call, or across the session, as a treemap or a ranked list.
- **Context lifespans:** when each item entered and left the context, searchable and filterable.
- **Cache and cost:** cache reads and writes per call, and each call's cost, recorded or estimated from bundled price data.

Standalone Highwater runs locally: it serves its interface on `127.0.0.1` and reads session files without changing them. The optional bb plugin sends analyses through your bb server to your client, not to another analysis service.

## bb plugin (experimental)

The [bb plugin](integrations/bb/README.md) adds a live **Context** tab and a compact context summary to Pi, Claude Code and Codex threads. It downloads a pinned, checksum-verified Highwater binary on the agent's machine when first needed; no separate Highwater installation is required. Cached binaries work offline. See the plugin guide for installation, platform validation and limits.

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

Without options, Highwater finds sessions in each tool's default location, when it exists:

| Agent | Default location | Option |
| --- | --- | --- |
| Pi | `~/.pi/agent/sessions` (or Pi's configured session folder), and bb's Pi sessions | `--pi-root <dir>` (repeatable) |
| OpenCode | `opencode.db` and `opencode-stable.db` in `$XDG_DATA_HOME/opencode` (default `~/.local/share/opencode`) | `--opencode-db <file>` (repeatable) |
| Claude Code | `$CLAUDE_CONFIG_DIR/projects` (default `~/.claude/projects`) | `--claude-root <dir>` (repeatable) |
| Codex | `$CODEX_HOME` (default `~/.codex`) | `--codex-home <dir>` (repeatable) |
| Copilot app and CLI | `$COPILOT_HOME` (default `~/.copilot`) | `--copilot-home <dir>` (repeatable) |
| VS Code Copilot Chat | The `User` folders for VS Code and VS Code Insiders | `--vscode-user-dir <dir>` (repeatable; accepts `User` or its parent) |

Each option replaces only that source's default. To read only the locations you specify, add `--no-default-sources`. If no sessions are found, the terminal and viewer list the locations checked and the options for changing them. Use `--port` to choose a different port (the default is 43123), or `--port 0` to choose a free one. Run `highwater serve --help` for more options.

By default Highwater saves session figures and copies of your typed prompts in a local SQLite cache so you can search them. Use `--session-cache <path>` or `HIGHWATER_SESSION_CACHE` to choose the file. Use `--no-session-cache` or `HIGHWATER_NO_SESSION_CACHE=1` to keep the index in memory and compute figures on each start. Use `--no-prompt-search` or `HIGHWATER_NO_PROMPT_SEARCH=1` to disable prompt indexing and search. Use `--no-session-figures` or `HIGHWATER_NO_SESSION_FIGURES=1` to also skip computing Cost, Model, Calls and Peak recorded input.

Highwater rejects requests addressed to any name other than `127.0.0.1` or `localhost`, so other web pages cannot read session data through it.

## Token reports

`highwater session list` finds recent sessions by reference, with `--search` for catalogue text. `highwater report` lists where recent sessions in the current repository spent tokens: the large tool results that stayed in context longest, and the commands run again and again. `--json` gives the same report for an agent to read, and `highwater skill install` installs a skill that has Codex, Claude Code or another agent read it and suggest changes, such as narrower commands, a new skill or script, or shorter instructions. See [Token reports](docs/report.md).

## How accurate it is

Session files record how many input tokens each call used, and some record its cost, but none record how those tokens divide between items. Highwater counts each item's tokens locally, with OpenAI's tokenisers, a port of [ctok](https://github.com/sanderland/ctok)'s reconstructed Claude tokenisers, the Gemma 4 vocabulary for Gemini models, or a character estimate, and compares the total with the input each call reported. The **Estimates** indicator rates how closely they match. Some content is not recorded at all, such as the system prompt in Claude Code; Highwater shows that as a separate measured item rather than guessing its contents. [Data semantics](docs/data-semantics.md) explains what is recorded, what is estimated and how missing values are kept apart.

## Documentation

- [User guide](docs/user-guide.md): the River, Composition, lifespans, view links and the cache and cost track.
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
