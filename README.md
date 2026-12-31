# <img src="docs/images/logo.svg" alt="" width="32" height="32"> Highwater

Highwater shows how a coding agent's context window fills up over a session, and what your sessions cost. It reads the session files that Pi, OpenCode, Claude Code, Codex, the Copilot app and CLI, and VS Code Copilot Chat already write.

**Home** compares cost, tokens, cost per prompt and cache reads across all your sessions, by project, agent, model or provider.

![Highwater Home showing daily cost over 90 days for five projects, a breakdown by project and the first three of 372 sessions](docs/images/home.png)

Open a session to see what was in context at every model call. The Context River draws each item (messages, tool results, the system prompt, compaction summaries) as a band that you can follow from the call where it appears to the call where it leaves.

![A Claude Code session with 314 model calls. The Context River shows tool results, assistant messages and thinking growing to about 380,000 tokens, then a compaction and further growth.](docs/images/context-river.png)

- **Context River:** every context item's estimated size at every call, with compactions, the input each call reported, and zoom, pan and keyboard navigation.
- **Composition:** what made up the context at one call, or across the session, as a treemap or a ranked list.
- **Context lifespans:** when each item entered and left the context, searchable and filterable.
- **Cache & cost:** cache reads and writes per call, and each call's cost, recorded or estimated from bundled price data.

Highwater runs on your machine and never changes the session files.

## bb plugin

The [bb plugin](integrations/bb/README.md) adds a live **Context** tab and a compact context summary to Pi, Claude Code, Codex and OpenCode threads. If the plugin can't find a suitable version on the agent machine's `PATH`, it downloads one and verifies it. OpenCode needs a binary with lazy OpenCode lookup, which the published Highwater 1.3.0 binary lacks. You can [choose a local build](integrations/bb/README.md) instead. The plugin sends analyses, which include session content, through your bb server to your bb client.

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

With Cargo (Rust 1.97 or newer; Node is not needed):

```bash
cargo install --git https://github.com/nickcox/highwater --locked
```

## Run

```bash
highwater serve
```

Then open the URL it prints. You can leave out `serve`: `highwater` does the same and takes the same options.

The viewer opens on [Home](docs/user-guide.md#home). To open the most recently changed session instead, add `--latest` or set `HIGHWATER_LATEST=1`. The [viewer walkthrough](docs/user-guide.md#getting-started) explains how to open a session and read the Context River.

### What is stored locally

By default, Highwater keeps a SQLite cache of session figures and the text of the prompts you typed, so the viewer can search them. The standalone viewer sends nothing off your machine. It listens only on `127.0.0.1` and accepts only requests addressed to its own local address.

There is one cache file, `sessions-<hash>.db`, for each set of session locations. It is in `~/Library/Caches/highwater` on macOS, `%LOCALAPPDATA%\highwater` on Windows, and `$XDG_CACHE_HOME/highwater` on Linux (`~/.cache/highwater` if `XDG_CACHE_HOME` is unset or not an absolute path).

Only one standalone server uses a given cache file at a time. If another server holds the lock, Highwater warns once and uses memory until restart. Recomputing figures and Home statistics and rebuilding prompt search can take more time, CPU and memory.

Use `--no-prompt-search` to stop storing and searching typed prompts. To delete prompts already stored, follow the steps in [the user guide](docs/user-guide.md#delete-stored-prompts).

### Options

Each location option can be repeated and replaces only that agent's default locations. If no sessions are found, the terminal and viewer list the locations checked and the options for changing them.

| Option | What it does | Default |
| --- | --- | --- |
| `--pi-root <dir>` | Read Pi sessions from this folder. | [Pi's configured and default folders, including bb's Pi sessions](docs/sources/pi.md#where-sessions-are). |
| `--no-default-sources` | Read only locations given on the command line. | Search default locations for agents without an explicit location. |
| `--opencode-db <file>` | Read this OpenCode database. | `opencode.db` and `opencode-stable.db` in `$XDG_DATA_HOME/opencode` (otherwise `~/.local/share/opencode`). |
| `--claude-root <dir>` | Read Claude Code projects from this folder. | `$CLAUDE_CONFIG_DIR/projects` or `~/.claude/projects`. |
| `--vscode-user-dir <dir>` | Read VS Code Copilot Chat sessions. Give a `User` folder or its parent. | The [VS Code and VS Code Insiders `User` folders](docs/sources/vscode-copilot.md#where-sessions-are). |
| `--codex-home <dir>` | Use this Codex home folder, which contains `sessions` and `archived_sessions`. | `$CODEX_HOME` or `~/.codex`. |
| `--copilot-home <dir>` | Use this Copilot app and CLI home folder, which contains `session-state`. | `$COPILOT_HOME` or `~/.copilot`. |
| `--latest` | Open the most recently changed session when there is no [view link](docs/user-guide.md#view-links). | Open Home. |
| `--projects-file <path>` | Read [project mappings](docs/user-guide.md#project-grouping) from this JSON file. | [`highwater/projects.json` in your settings folder](docs/user-guide.md#project-grouping), if it exists. |
| `--port <port>` | Choose the viewer's local port. Use `0` to choose a free one. | `43123` |
| `--tokenization <mode>` | Choose how to estimate token counts: `auto`, `strict`, `heuristic` or `off`. | `auto` |
| `--no-session-figures` | Turn off Home statistics, session list figures, prompt search and the cache. | All on. |
| `--session-cache <path>` | Choose the SQLite file for figures and typed prompts. | [The location above](#what-is-stored-locally). |
| `--no-session-cache` | Compute figures without a cache file. Keep the prompt index in memory if search is enabled. | Use the cache file. |
| `--no-prompt-search` | Turn off typed prompt indexing and search. | Prompt search on. |
| `-h`, `--help` | Print help. Use `highwater serve --help` for viewer options. | |
| `-V`, `--version` | Print the version. | |

<details>
<summary>Environment variables</summary>

| Environment variable | Equivalent option |
| --- | --- |
| `HIGHWATER_LATEST` | `--latest` |
| `HIGHWATER_PROJECTS_FILE` | `--projects-file <path>` |
| `HIGHWATER_NO_SESSION_FIGURES` | `--no-session-figures` |
| `HIGHWATER_SESSION_CACHE` | `--session-cache <path>` |
| `HIGHWATER_NO_SESSION_CACHE` | `--no-session-cache` |
| `HIGHWATER_NO_PROMPT_SEARCH` | `--no-prompt-search` |

</details>

**Upgrading from before 1.0.** Highwater no longer accepts `--session-root A`. Use `--pi-root A --no-default-sources` instead, repeating `--pi-root` for each folder, and keep any other location options. For a command that names a single session from an agent other than Pi, or uses `--harness` with one, you only need to remove `--session-root A`.

## Token reports

`highwater report` shows where recent sessions in the current repository spent tokens: the large tool results that stayed in context longest, and the commands run again and again. `highwater session list` finds sessions to report on.

`highwater skill install` installs a skill that lets Codex, Claude Code or another agent read the report and suggest changes, such as narrower commands, a new script or shorter instructions. See [Token reports](docs/report.md).

## How accurate it is

Session files record how many input tokens each call used, and some record its cost, but none record how those tokens divide between items. Highwater estimates each item's tokens locally with a tokeniser for OpenAI, Claude or Gemini models, or from the number of characters for other models. It compares the total with the input each call reported, and the **Estimates** indicator rates how closely they match.

Some content is not recorded at all, such as the system prompt in Claude Code. Highwater shows it as a separate item instead of guessing its contents. Highwater uses costs recorded by the agent or estimates from bundled prices. It uses API rates for subscriptions and for Claude Code and Codex calls where the logs don't distinguish subscriptions from API keys. The total can differ from what you paid. [Data semantics](docs/data-semantics.md) explains what is recorded, what is estimated and how missing values are kept apart.

## Documentation

- [User guide](docs/user-guide.md): Home, project grouping, the Context River, Composition, lifespans and view links.
- [Viewer reference](docs/viewer-reference.md): viewer controls, links and preferences.
- [Glossary](docs/glossary.md): the terms used in the viewer and reports.
- [Data semantics](docs/data-semantics.md): tokenisation, cost, the analysis API, and what each number means.
- [Token reports](docs/report.md): `highwater report`, `session list`, `session turns`, `session show` and the `token-efficiency` skill.
- Sources: [Pi](docs/sources/pi.md), [OpenCode](docs/sources/opencode.md), [Claude Code](docs/sources/claude-code.md), [Codex](docs/sources/codex.md), [Copilot app and CLI](docs/sources/copilot.md) and [VS Code Copilot Chat](docs/sources/vscode-copilot.md).
- [Architecture](docs/architecture.md) and [development](docs/development.md): how it is built, and how to change and check it.

## Third-party data

Highwater includes data from other projects:

- Model prices from [models.dev](https://github.com/anomalyco/models.dev), with corrections from [wakamex/model-prices](https://github.com/wakamex/model-prices).
- Claude tokeniser vocabularies from [ctok](https://github.com/sanderland/ctok).
- OpenAI tokeniser vocabularies from [tiktoken](https://github.com/openai/tiktoken).
- The Gemma 4 tokeniser vocabulary, used for Gemini models, from [google/gemma-4-12B-it](https://huggingface.co/google/gemma-4-12B-it).

[Third-party notices](THIRD_PARTY_NOTICES.md) has the licences and attributions for these and for the code in Highwater's releases.

## Licence

[MIT](LICENSE)
