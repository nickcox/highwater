# Highwater glossary

- **Agent:** The coding tool that recorded a session, such as Pi, Claude Code or Codex. The CLI option for choosing one is still called `--harness`.
- **Session:** A conversation or task recorded by an agent, including its messages, model calls and tool activity where available. Highwater identifies it in commands and view links by a short session reference.
- **Call (model call):** One request to a model, not one run of a tool. Highwater counts calls it can see in the session records, including some failed attempts.
- **Turn:** The model calls that answer one request. A user turn starts with a request from the user; see [how the viewer and report identify turns](data-semantics.md#user-turns).
- **Item and item types:** An item is one part of the context, such as a user message, tool result or system prompt. **Item types** is the display that groups items by type in the [Context River](user-guide.md#the-context-river).
- **Context and calculated context:** Context is the input sent to the model on a call. Calculated context is Highwater's token estimate for the items shown at that call, not the provider's recorded input count.
- **Peak context:** The largest calculated context across the session's calls. It appears in the [session summary](user-guide.md#the-session-summary).
- **Peak recorded input:** The largest complete input count recorded for any call in the session, including uncached input, cache reads and cache writes. Highwater leaves out calls with incomplete input counts; see [session catalogue](data-semantics.md#session-catalogue).
- **Cache read and cache write:** A cache read counts input tokens the provider reused from its cache. A cache write counts input tokens the provider added to its cache, when it reports that figure; see [Cache & cost](user-guide.md#cache--cost).
- **Compaction:** The agent replaces some earlier context with a shorter summary. It can keep some items unchanged; the [Context River](user-guide.md#the-context-river) shows which were replaced and which stayed.
- **Cost:** Recorded charges where the agent logs them, otherwise an estimate at API prices. Calls covered by a subscription are priced at API rates too; see [cost assessment](data-semantics.md#cost-assessment).
- **Partial (cost):** Some cost is known, but one or more calls have no price, or a combined total is missing figures for some sessions. The amount does not include those missing costs.
- **Token-turns:** The sum of an item's estimated tokens over the calls that included it. An item estimated at 100 tokens on each of five calls contributes 500 token-turns; this is not a count of user turns.
- **Subagent and child session:** A subagent is an agent started by another agent to do part of its work. When Highwater can identify its separate log as a child session, it can show the link to the parent without merging their contexts; see [Opening a session](user-guide.md#opening-a-session).
