<script lang="ts">
  import { formatThreadMentions, useThreadMentions } from '../thread-mentions';
  const { labels: threadLabels } = useThreadMentions();
  import ThreadMentionText from './ThreadMentionText.svelte';
  import { classificationUnavailable, sessionCost, sessionCostCoverage } from '../cost-assessment';
  import { recordedCoverageNote } from '../recorded-usage';
  import type { IndexedAnalysis, RecordedTurn } from '../types';
  import { responseDuration } from './call-timing';
  import InfoPopover from './InfoPopover.svelte';

  let {
    turn,
    callIndex,
    indexed,
    onSelectItem = () => {},
  }: {
    turn: RecordedTurn;
    callIndex: number;
    indexed: IndexedAnalysis;
    onSelectItem?: (id: string) => void;
  } = $props();
  let expandedTurn = $state.raw<RecordedTurn>();
  let expanded = $derived(expandedTurn === turn);
  let typedText = $state<HTMLSpanElement>();
  let promptHeight = $state(0);
  let promptWidth = $state(0);
  let canExpand = $state(false);
  $effect(() => {
    const [text, width, height] = [typedText, promptWidth, promptHeight];
    const frame = requestAnimationFrame(() => {
      canExpand = !!text && width > 0 && text.scrollHeight > height;
    });
    return () => cancelAnimationFrame(frame);
  });
  let preview = $derived.by(() => {
    if (turn.promptIsTyped || !turn.promptItemId) return '';
    const text = indexed.itemById.get(turn.promptItemId)?.preview?.text ?? '';
    const lines = text.split(/\r?\n/).filter((line) => line.trim());
    let shown = (turn.prompt ?? '').replace(/…$/, '').trim();
    while (lines.length && shown) {
      const line = lines[0].trim();
      if (!shown.startsWith(line) && !line.startsWith(shown)) break;
      lines.shift();
      shown = shown.slice(line.length).trim();
    }
    return lines.join('\n');
  });
  let unfinished = $derived(turn.status === 'unfinished');
  let count = $derived(turn.lastCall - turn.firstCall + 1);
  let { tools, failedTools, showSplit } = $derived.by(() => {
    let tools = 0;
    let failedTools = 0;
    let showSplit = true;
    for (let i = turn.firstCall; i <= turn.lastCall; i++) {
      const call = indexed.callByIndex.get(i);
      if (!call || classificationUnavailable(call.costAssessment)) showSplit = false;
      for (const tool of call?.toolCallsAfter ?? []) {
        tools++;
        if (tool.failed) failedTools++;
      }
    }
    return { tools, failedTools, showSplit };
  });
  let summary = $derived(turn.summary);
  let cost = $derived(summary ? sessionCost(summary.costSummary) : null);
  let costCoverage = $derived(summary ? sessionCostCoverage(summary.costSummary) : null);
  let usageCoverage = $derived(
    summary
      ? summary.reportedUsageCoverage.recordedCalls === 0
        ? 'No call in this turn has recorded usage.'
        : recordedCoverageNote(summary.reportedUsageCoverage)
      : null,
  );
  const tokens = (value: number | null) =>
    value === null ? 'Unknown' : value.toLocaleString('en-AU');
  const timingId = $props.id();
  let position = $derived(callIndex - turn.firstCall + 1);
  let positionPercent = $derived(count > 1 ? ((position - 1) / (count - 1)) * 100 : 0);
  let estimatedElapsed = $derived(turn.durationEstimated === true);
  let timingNote = $derived(
    unfinished
      ? 'From the user message to the latest recorded entry in this turn, including tool work.'
      : estimatedElapsed
        ? 'Estimated from the user message and final assistant response timestamps, including tool work.'
        : turn.durationEstimated === undefined
          ? 'Whole-turn elapsed time, including tool work.'
          : indexed.analysis.session.source === 'vscode-copilot'
            ? 'From the saved request and completion timestamps, including tool work.'
            : 'Whole-turn time reported by the agent, including tool work.',
  );
  const statuses = {
    completed: 'Completed',
    failed: 'Failed',
    interrupted: 'Interrupted',
    unfinished: 'In progress or no end recorded',
  };
</script>

<section class="turn" aria-label="Turn">
  <div class="heading">
    <h4>Turn</h4>
    {#if turn.status && Object.prototype.hasOwnProperty.call(statuses, turn.status)}
      <span class="status-group">
        <span class="status">{statuses[turn.status]}</span>
        {#if unfinished}<InfoPopover id={`${timingId}-status`} label="About this turn's status">
            The turn may still be running. If it has stopped, the agent did not record when it
            ended.
          </InfoPopover>{/if}
      </span>
    {/if}
  </div>
  {#if turn.promptItemId}
    <button
      class="prompt"
      aria-label={turn.promptIsTyped ? 'Show starting message' : undefined}
      title="Show the message that started this turn"
      aria-describedby={`${timingId}-prompt-action`}
      onclick={() => onSelectItem(turn.promptItemId!)}
    >
      {#if turn.promptIsTyped && turn.prompt}
        <span
          class="typed"
          class:collapsed={!expanded}
          id={`${timingId}-typed-prompt`}
          bind:this={typedText}
          bind:clientHeight={promptHeight}
          bind:clientWidth={promptWidth}
        >
          {formatThreadMentions(turn.prompt, $threadLabels)}
        </span>
      {:else}
        {formatThreadMentions(turn.prompt ?? 'Show starting message', $threadLabels)}
      {/if}
    </button>
    {#if turn.promptIsTyped && (expanded || canExpand)}
      <button
        class="toggle-prompt"
        aria-expanded={expanded}
        aria-controls={`${timingId}-typed-prompt`}
        onclick={() => (expandedTurn = expanded ? undefined : turn)}
      >
        {expanded ? 'Show less' : 'Show more'}
      </button>
    {/if}
    <span id={`${timingId}-prompt-action`} class="sr-only">
      Show the message that started this turn
    </span>
  {:else if turn.prompt}
    <p class="prompt">{formatThreadMentions(turn.prompt, $threadLabels)}</p>
  {/if}
  {#if preview}<p class="preview"><ThreadMentionText text={preview} /></p>{/if}
  <dl>
    <div>
      <dt>
        Elapsed{#if turn.durationMs !== null}<InfoPopover
            id={`${timingId}-elapsed`}
            label="What turn elapsed time measures"
          >
            {timingNote}
          </InfoPopover>{/if}
      </dt>
      <dd class:duration={turn.durationMs !== null}>
        {turn.durationMs !== null
          ? unfinished
            ? '≥ '
            : estimatedElapsed
              ? 'About '
              : ''
          : ''}{responseDuration(turn.durationMs)}
      </dd>
    </div>
    <div>
      <dt>
        {turn.combinedCalls ? 'Call entries' : 'Model calls'}
      </dt>
      <dd>{count}</dd>
    </div>
    <div>
      <dt>Tool calls</dt>
      <dd>{tools}</dd>
    </div>
  </dl>
  {#if turn.combinedCalls}<p class="note">
      Some model calls are recorded together, so the exact count is unavailable.
    </p>{/if}
  {#if summary}
    <details class="whole-turn">
      <summary>{unfinished ? 'So far' : 'Whole turn'}</summary>
      <dl>
        <div>
          <dt>Cost</dt>
          <dd>{cost?.value ?? 'Unknown'}</dd>
        </div>
        <div>
          <dt>Input</dt>
          <dd>
            {summary.firstCallInputTokens === null && summary.lastCallInputTokens === null
              ? 'Unknown'
              : summary.firstCallInputTokens === null
                ? tokens(summary.lastCallInputTokens)
                : summary.lastCallInputTokens === null
                  ? tokens(summary.firstCallInputTokens)
                  : `${tokens(summary.firstCallInputTokens)} → ${tokens(summary.lastCallInputTokens)}`}
          </dd>
        </div>
        <div>
          <dt>Output tokens</dt>
          <dd>{tokens(summary.reportedCompletionTokens)}</dd>
        </div>
        {#if failedTools > 0}<div>
            <dt>Failed tool calls</dt>
            <dd>{failedTools}</dd>
          </div>{/if}
      </dl>
      {#if !cost}<p class="note">No calls have a recorded cost or a usable price.</p>{/if}
      {#if costCoverage}<p class="note">{costCoverage}</p>{/if}
      {#if showSplit && cost?.split}<p class="note">{cost.split}</p>{/if}
      {#if summary.firstCallInputTokens === null || summary.lastCallInputTokens === null}
        <p class="note">
          {summary.firstCallInputTokens === null && summary.lastCallInputTokens === null
            ? 'Input was not recorded for the first or last call.'
            : summary.firstCallInputTokens === null
              ? 'Input shown for the last call; first call input was not recorded.'
              : 'Input shown for the first call; last call input was not recorded.'}
        </p>
      {/if}
      {#if usageCoverage}<p class="note">{usageCoverage}</p>{/if}
      {#if summary.reportedCompletionTokens === null}<p class="note">
          Output tokens were not recorded.
        </p>{/if}
    </details>
  {/if}
  <p class="position">
    <span class="position-label">
      {turn.combinedCalls ? 'Entry' : 'Call'}
      {position} of {count}{unfinished ? ' so far' : ''} in this turn
    </span>
    {#if count > 1}
      <span class="track" aria-hidden="true">
        <span class="marker" style:left={`${positionPercent}%`}></span>
      </span>
    {/if}
  </p>
</section>

<style>
  .whole-turn {
    margin-block-start: 0.5rem;
  }
  .whole-turn > summary {
    cursor: pointer;
    font-size: 0.8rem;
  }
  .whole-turn dd {
    overflow-wrap: anywhere;
  }
  .turn {
    border-block-start: 1px solid var(--separator);
    margin-block-start: 0.75rem;
    padding-block-start: 0.75rem;
  }
  .heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.4rem;
  }
  .status-group {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
  }
  h4,
  p {
    margin: 0;
  }
  .status,
  .note,
  dt {
    font-size: 0.75rem;
    color: var(--muted);
  }
  .prompt {
    margin-block-start: 0.4rem;
    overflow-wrap: anywhere;
  }
  .typed {
    display: block;
    white-space: pre-wrap;
  }
  .typed.collapsed {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    overflow: hidden;
  }
  .toggle-prompt {
    display: block;
  }
  button.prompt {
    border: 0;
    padding: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }
  button.prompt:hover,
  button.prompt:focus-visible {
    background-color: var(--surface-raised);
    text-decoration: underline;
  }
  button.prompt:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 3px;
  }
  .preview {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
    white-space: pre-line;
    color: var(--muted);
    margin-block-start: 0.4rem;
  }
  dl {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.4rem;
    margin: 0.5rem 0;
  }
  dl > div {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  dt {
    display: flex;
    align-items: center;
  }
  dd {
    margin: 0.15rem 0 0;
    font-variant-numeric: tabular-nums;
    font-weight: 600;
  }
  .duration {
    white-space: nowrap;
  }
  .position {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-block-start: 0.5rem;
    font-size: 0.75rem;
    color: var(--muted);
  }
  .position-label {
    flex: 0 1 auto;
  }
  .track {
    flex: 1 1 2rem;
    min-width: 2rem;
    position: relative;
    height: 2px;
    margin-inline: 4px;
    background: var(--control-border);
  }
  .marker {
    position: absolute;
    top: 50%;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--accent);
    transform: translate(-50%, -50%);
  }
</style>
