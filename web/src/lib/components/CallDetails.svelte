<script module lang="ts">
  let nextContributionId = 0;

  function approximate(
    value: number | null,
    format: (value: number | null | undefined) => string,
    includesPartialEstimates: boolean,
  ): string {
    const text = format(value);
    return value !== null && includesPartialEstimates ? `≈ ${text}` : text;
  }
</script>

<script lang="ts">
  import PathLabel from './PathLabel.svelte';
  import { formatThreadMentions, useThreadMentions } from '../thread-mentions';
  const { labels: threadLabels } = useThreadMentions();
  const displayItemLabel: typeof originalDisplayItemLabel = (...args) =>
    formatThreadMentions(originalDisplayItemLabel(...args), $threadLabels);
  import { tokenizerNote, estimateMethodLabel } from '../token-estimate';
  import { sessionWideExplanationCodes } from '../estimate-quality';
  import type { IndexedAnalysis, ModelCall } from '../types';
  import { displayItemLabel as originalDisplayItemLabel } from '../item-label';
  import { describeTokenDiagnostic } from '../diagnostics';
  import { describeEconomicsCode } from '../economics';
  import { describeCostBasis, isPiSource } from '../cost-basis';
  import {
    costKindLabel,
    costRateLine,
    costRuleText,
    formatAssessedCost,
    RANGE_EXPLANATION,
    recordedByHarnessLine,
  } from '../cost-assessment';
  import { recordedResponseMetrics, outputAccountingLabel } from '../recorded-usage';
  import CopyButton from './CopyButton.svelte';
  import ItemContribution from './ItemContribution.svelte';
  import { callInputComparison } from '../context-river/reported-input';
  import { cacheShareChangeLabel, cacheShareDeltaLabel } from '../context-river/economics-track';
  import { cachePolicy } from '../economics-policy';
  import { callChanges, itemContributions } from './item-contribution';
  import { summariseTools } from './tool-summary';
  import { responseDuration, effectiveOutputRate, timingExplanation } from './call-timing';
  import InfoPopover from './InfoPopover.svelte';
  import TurnDetails from './TurnDetails.svelte';
  import {
    inspectorSections,
    rememberSection,
    type InspectorSections,
  } from '../state/inspector-sections';
  const contributionId = `call-contribution-${nextContributionId++}`;
  import {
    coverageLabel,
    formatCost,
    formatInteger,
    formatMetric,
    formatPercent,
    formatRatioPercent,
  } from '../context-river/format';

  let {
    sections = inspectorSections(),
    call,
    indexed,
    pinned = false,
    onSelectItem = () => {},
    onPinCall = () => {},
    onBackToCallOverview,
    backToCallOverviewLabel,
  }: {
    sections?: InspectorSections;
    call: ModelCall | null;
    indexed: IndexedAnalysis;
    pinned?: boolean;
    onSelectItem?: (id: string) => void;
    onPinCall?: (index: number) => void;
    onBackToCallOverview?: () => void;
    backToCallOverviewLabel?: string;
  } = $props();

  let partialMetrics = $derived(call?.tokenAnalysis.metricsIncludePartialEstimates ?? false);
  let inputComparison = $derived(call ? callInputComparison(indexed, call) : null);

  let compaction = $derived(
    call?.compactionBefore ? (indexed.compactionById.get(call.compactionBefore) ?? null) : null,
  );
  let toolSummaries = $derived(summariseTools(call?.toolCallsAfter ?? []));
  let recordedMetrics = $derived(call ? recordedResponseMetrics(call.usage) : []);
  let explanationCodes = $derived(call?.tokenAnalysis.explanationCodes ?? []);
  // The session note already gives explanations that apply to every call.
  let sessionWideCodes = $derived(sessionWideExplanationCodes(indexed.analysis));
  let callExplanationCodes = $derived(
    explanationCodes.filter((code) => !sessionWideCodes.has(code)),
  );
  let turn = $derived(
    indexed.analysis.turns?.find(
      (turn) => call && turn.firstCall <= call.index && call.index <= turn.lastCall,
    ),
  );
  let readerTimingBasis = $derived(indexed.analysis.session.callTimingBasis);
  let traceUnavailable = $derived(
    readerTimingBasis === 'vscode-copilot-trace-spans' && call?.timing.startedAtMs == null,
  );
  let showTimingMetrics = $derived(
    call?.timing.durationMs != null ||
      readerTimingBasis === 'pi-message-timestamps' ||
      readerTimingBasis === 'copilot-usage-duration',
  );

  let economicsExplanationCodes = $derived(call?.economics.explanationCodes ?? []);
  let compactionCall = $derived(
    call !== null &&
      call !== undefined &&
      call.stopReason !== 'compaction-aggregate' &&
      (call.stopReason === 'compaction-call' ||
        indexed.analysis.compactions.some(
          (compaction) => compaction.details.summaryCall === call.index,
        )),
  );
  let source = $derived(indexed.analysis.session.source);
  let showCostComponents = $derived(indexed.analysis.session.recordsCostComponents !== false);
  let showRecordedTotals = $derived(showCostComponents || source === 'opencode');
  let costCopy = $derived(describeCostBasis(indexed.analysis.economics.costBasis, source));
  let costAssessment = $derived(call?.costAssessment ?? null);
  let costRate = $derived(costAssessment ? costRateLine(costAssessment) : null);
  let timingText = $derived(timingExplanation(call?.timing.basis ?? null, traceUnavailable));
  let costRecorded = $derived(
    costAssessment ? recordedByHarnessLine(costAssessment, indexed.analysis.session.source) : null,
  );
  let tokenProfile = $derived(
    call?.tokenizationProfileId
      ? (indexed.analysis.tokenAnalysis.profiles.find(
          (profile) => profile.id === call?.tokenizationProfileId,
        ) ?? null)
      : null,
  );

  let { added, dropped } = $derived(callChanges(indexed, call));
  let previousCall = $derived(dropped.baseline);
  let addedContributions = $derived(itemContributions(added, 'added'));
  let droppedContributions = $derived(itemContributions(dropped, 'dropped'));

  function itemLabel(id: string): string {
    return displayItemLabel(indexed.itemById.get(id), id);
  }

  function measuredShare(modelCall: ModelCall | null | undefined) {
    if (!modelCall || modelCall.usage.placeholder) return null;
    const { cacheReadMeasured, cacheReadRatio, promptTokens, usageCompleteness, policyId } =
      modelCall.economics;
    const reads = modelCall.usage.cacheRead;
    // Older Pi and Claude Code readers kept absent counters distinct from zero.
    const measured =
      cacheReadMeasured === undefined
        ? reads !== 0 || ['pi', 'claude-code'].includes(indexed.analysis.session.source)
        : cacheReadMeasured === true;
    if (
      !measured ||
      !cachePolicy(policyId) ||
      usageCompleteness !== 'complete' ||
      !promptTokens ||
      promptTokens < 0 ||
      cacheReadRatio == null ||
      !Number.isFinite(cacheReadRatio) ||
      reads == null ||
      reads < 0 ||
      reads > promptTokens ||
      (reads === 0) !== (cacheReadRatio === 0)
    )
      return null;
    return { ratio: cacheReadRatio, reads, prompt: promptTokens };
  }

  function comparisonPercent(ratio: number) {
    return ratio > 0 && ratio < 0.0005 ? '<0.1%' : formatRatioPercent(ratio);
  }

  function sharePercent(ratio: number) {
    return ratio === 0 ? '0%' : comparisonPercent(ratio);
  }

  let share = $derived(measuredShare(call));
  // Some readers subtract a default zero from the prompt to get the input bucket.
  let ambiguousZero = $derived(
    call && call.economics.cacheReadRatio !== null && !share && call.usage.cacheRead === 0,
  );
  let change = $derived.by(() => {
    const event = call?.economics.cacheRatioDiscontinuity;
    return share && event && measuredShare(indexed.callByIndex.get(event.previousCallIndex))
      ? event
      : null;
  });
  let drop = $derived(change?.direction === 'drop' ? change : null);

  let inputCategory = $derived(cachePolicy(call?.economics.policyId)?.inputCategory);
  const inputBucketLabels = {
    fresh: 'Fresh input',
    uncached: 'Uncached input',
    nonRead: 'Non-cache-read input (may include writes)',
  };

  function cacheWriteValue(): string {
    if (!call) return 'Unknown';
    switch (call.economics.cacheWriteStatus) {
      case 'reported':
        return formatMetric(call.usage.cacheWrite);
      case 'notReported':
        return 'Not separately reported';
      case 'notRetainedByPi':
        return isPiSource(indexed.analysis.session.source)
          ? 'Not retained by Pi'
          : 'Not retained by the agent';
      default:
        return `Recorded value: ${formatMetric(call.usage.cacheWrite)}`;
    }
  }

  const inputShareLabels = {
    fresh: 'Fresh-input share',
    uncached: 'Uncached-input share',
    nonRead: 'Fresh / uncached input share',
  };

  function cacheWriteLabel(): string {
    if (!call) return 'Cache write';
    return call.economics.cacheWriteStatus === 'unsupported'
      ? 'Cache write (raw field)'
      : 'Cache write';
  }

  function ratioValue(value: number | null): string {
    if (value !== null) return formatPercent(value);
    if (!call) return 'Unknown';
    if (call.economics.usageCompleteness === 'unsupported') return 'Unsupported policy';
    if (call.economics.usageCompleteness === 'missing') return 'Provider usage missing';
    if (call.economics.usageCompleteness === 'partial') return 'Provider usage incomplete';
    if (call.economics.promptTokens === 0) return 'No prompt tokens';
    return 'Unavailable';
  }

  function cacheWriteShareValue(): string {
    if (!call) return 'Unknown';
    if (call.economics.cacheWriteStatus === 'notReported') return 'Not separately reported';
    if (call.economics.cacheWriteStatus === 'notRetainedByPi') {
      return isPiSource(indexed.analysis.session.source)
        ? 'Not retained by Pi'
        : 'Not retained by the agent';
    }
    if (call.economics.cacheWriteStatus === 'unsupported') return 'Unsupported policy';
    return ratioValue(call.economics.cacheWriteRatio);
  }

  function freshRatioValue(): string {
    if (!call) return 'Unknown';
    if (inputCategory === 'nonRead') {
      return 'Unavailable; writes may be included in non-read input';
    }
    return ambiguousZero ? 'Unknown' : ratioValue(call.economics.freshRatio);
  }
</script>

{#if call}
  <section class="call-details" aria-label={`${pinned ? 'Pinned' : 'Model'} call ${call.index}`}>
    <header>
      <div>
        <h3 id="pinned-call-summary" tabindex="-1">
          {pinned ? 'Pinned call' : 'Call'}
          {call.index}
        </h3>
        <span>{call.provider ?? 'Unknown provider'} / {call.model ?? 'Unknown model'}</span>
        {#if call.retried}<span class="retry-note">
            VS Code Copilot Chat recorded this call as a retry after an error.
          </span>{/if}
      </div>
      {#if onBackToCallOverview}
        <button type="button" onclick={onBackToCallOverview}>{backToCallOverviewLabel}</button>
      {/if}
    </header>

    <dl class="essential-metrics">
      <div>
        <dt>Input</dt>
        <dd>
          {call.usage.placeholder ? 'Unavailable' : formatMetric(call.reportedPromptTokens)}
          {#if call.stopReason === 'web-search-aggregate'}<small>
              The total of several requests: this response ran web searches, so it is not compared
              with the context.
            </small>{:else if compactionCall}<small>
              The compaction's own call, which wrote the summary that replaced the context.
            </small>{:else if call.stopReason === 'compaction-aggregate'}<small>
              The total of the compaction's requests, which wrote the summary that replaced the
              context.
            </small>{/if}
        </dd>
      </div>
      {#each recordedMetrics as metric}
        <div>
          <dt>{metric.label}</dt>
          <dd>{metric.value}</dd>
        </div>
      {/each}
      <div>
        <dt>Cost</dt>
        <dd aria-describedby={`${contributionId}-cost`}>
          {call.usage.placeholder
            ? 'Unavailable'
            : formatAssessedCost(call.costAssessment)}<InfoPopover
            id={`${contributionId}-cost`}
            label="How this cost is worked out"
          >
            <div class="cost-explanation">
              <p>{costRuleText(call.costAssessment, indexed.analysis.session.source)}</p>
              {#if call.costAssessment.amountHigh !== null}<p>{RANGE_EXPLANATION}</p>{/if}
              {#if costRate}<p>Rate: {costRate}.</p>{/if}
              {#if costRecorded}<p>{costRecorded}</p>{/if}
            </div>
          </InfoPopover><small>
            {costKindLabel(call.costAssessment, indexed.analysis.session.source)}
          </small>
        </dd>
      </div>
      {#if call.usage.placeholder || call.reportedUsageCompleteness !== 'complete' || call.economics.usageCompleteness !== call.reportedUsageCompleteness}
        <div>
          <dt>Provider usage</dt>
          <dd>
            {call.usage.placeholder
              ? 'Unavailable'
              : call.reportedUsageCompleteness}{#if call.economics.usageCompleteness !== call.reportedUsageCompleteness}<small>
                Audited policy: {call.economics.usageCompleteness}
              </small>{/if}
          </dd>
        </div>
      {/if}
      {#if showTimingMetrics}
        <div>
          <dt>Response time (approx.)</dt>
          <dd title={timingText} aria-describedby={`${contributionId}-timing`}>
            {responseDuration(call.timing.durationMs)}
          </dd>
        </div>
        <div>
          <dt>Effective output rate</dt>
          <dd title={timingText} aria-describedby={`${contributionId}-timing`}>
            {effectiveOutputRate(call.timing.effectiveOutputTokensPerSecond)}
          </dd>
        </div>
      {:else}
        <div>
          <dt>Timing</dt>
          <dd>
            {traceUnavailable ? 'Trace unavailable' : 'Not recorded'}<InfoPopover
              id={`${contributionId}-timing`}
              label="Why timing is not recorded"
            >
              {timingText}{#if traceUnavailable}
                The chat session file may still record token totals and tool activity.
              {/if}
            </InfoPopover>
          </dd>
        </div>
      {/if}
    </dl>
    {#if showTimingMetrics}<span class="timing-explanation" id={`${contributionId}-timing`}>
        {timingText}
      </span>{/if}

    <div class="cache-share" class:drop={drop !== null}>
      {#if drop}
        <strong>{drop.currentRatio === 0 ? 'No cache reads' : 'Cache-read share fell'}</strong>
        <span class="sr-only">
          From {sharePercent(drop.previousRatio)} to {sharePercent(drop.currentRatio)}
        </span>
        <span class="share-value" aria-hidden="true">
          <span class="secondary">{sharePercent(drop.previousRatio)} →</span>
          {sharePercent(drop.currentRatio)}
        </span>
        <span class="comparison">
          Compared with <button
            type="button"
            aria-label={`Pin previous call ${drop.previousCallIndex}`}
            onclick={() => onPinCall(drop.previousCallIndex)}
          >
            call {drop.previousCallIndex}
          </button>
        </span>
      {:else}
        <span class="secondary">Cache-read share</span>
        <span class="share-value">
          {#if share}
            {sharePercent(share.ratio)}
            <span class="secondary" aria-hidden="true">
              {formatMetric(share.reads)} / {formatMetric(share.prompt)}
            </span>
            <span class="sr-only">
              {formatInteger(share.reads)} cache-read tokens out of {formatInteger(share.prompt)} prompt
              tokens
            </span>
          {:else}Unknown{/if}
        </span>
      {/if}
    </div>
    {#if turn}<TurnDetails {turn} callIndex={call.index} {indexed} {onSelectItem} />{/if}

    {#if call.addedItemIds.length > 0 || call.droppedItemIds.length > 0}
      <details use:rememberSection={{ state: sections, key: 'changes' }}>
        <summary>
          Context changes · {formatInteger(call.transitionItemCounts.added)} added / {formatInteger(
            call.transitionItemCounts.retained,
          )} retained / {formatInteger(call.transitionItemCounts.dropped)} dropped
        </summary>
        <div
          class="change-lists"
          class:single={call.addedItemIds.length === 0 || call.droppedItemIds.length === 0}
        >
          {#if call.addedItemIds.length > 0}<div class="change-list">
              <h4>Added items ({formatInteger(call.addedItemIds.length)})</h4>
              <p class="change-baseline">Share of estimated added tokens</p>
              <ul role="list">
                {#each call.addedItemIds as id, rowIndex}
                  {@const contribution = addedContributions.get(id)!}
                  <li>
                    <button
                      type="button"
                      aria-label={`Select added item ${itemLabel(id)}`}
                      aria-describedby={`${contributionId}-added-${rowIndex}`}
                      title={`${itemLabel(id)} — ${contribution.detail}`}
                      onclick={() => onSelectItem(id)}
                    >
                      <PathLabel label={itemLabel(id)} /><ItemContribution
                        value={contribution}
                        descriptionId={`${contributionId}-added-${rowIndex}`}
                      />
                    </button>
                  </li>{/each}
              </ul>
            </div>{/if}
          {#if call.droppedItemIds.length > 0}<div class="change-list">
              <h4>Dropped items ({formatInteger(call.droppedItemIds.length)})</h4>
              <p class="change-baseline">
                {#if previousCall}Share of estimated dropped tokens · previous call {previousCall.index}{:else}Previous
                  call unavailable{/if}
              </p>
              <ul role="list">
                {#each call.droppedItemIds as id, rowIndex}
                  {@const contribution = droppedContributions.get(id)!}
                  <li>
                    <button
                      type="button"
                      aria-label={`Select dropped item ${itemLabel(id)}`}
                      aria-describedby={`${contributionId}-dropped-${rowIndex}`}
                      title={`${itemLabel(id)} — ${contribution.detail}`}
                      onclick={() => onSelectItem(id)}
                    >
                      <PathLabel label={itemLabel(id)} /><ItemContribution
                        value={contribution}
                        descriptionId={`${contributionId}-dropped-${rowIndex}`}
                      />
                    </button>
                  </li>{/each}
              </ul>
            </div>{/if}
        </div>
      </details>
    {:else}
      <p>
        Context changes · {formatInteger(call.transitionItemCounts.added)} added / {formatInteger(
          call.transitionItemCounts.retained,
        )} retained / {formatInteger(call.transitionItemCounts.dropped)} dropped
      </p>
    {/if}
    {#if compaction}<p>
        Compaction · {formatInteger(compaction.sourceItemIds.length)} removed / {formatInteger(
          compaction.retainedItemIds.length,
        )} retained
      </p>{/if}

    {#if toolSummaries.length > 0}
      <div class="tool-summary">
        <b>Tools invoked after this response</b>
        <div class="tool-list">
          {#each toolSummaries as tool}
            <span class="tool-chip" class:failed={tool.failed}>
              {tool.name}{tool.count > 1 ? ` × ${tool.count}` : ''}{tool.failed ? ' · failed' : ''}
            </span>
          {/each}
        </div>
      </div>
    {/if}

    <details class="usage-breakdown" use:rememberSection={{ state: sections, key: 'usage' }}>
      <summary>Usage, cache and cost</summary>
      {#if call.usage.placeholder}
        {@const raw = call.usage.placeholder}
        <p class="economics-note">
          Failed or aborted attempt: recorded zeros are placeholders, not measured usage. Actual
          token consumption and cost are unavailable; partial output does not establish usage.
        </p>
        <h4>Raw recorded placeholders</h4>
        <dl class="detail-rows" aria-label="Raw recorded placeholders">
          {#each [['Input', raw.input], ['Output', raw.output], ['Cache read', raw.cacheRead], ['Cache write', raw.cacheWrite], ['Cache write 1h', raw.cacheWrite1h], ['Reasoning', raw.reasoning], ['Total tokens', raw.totalTokens]] as [label, value]}
            <div>
              <dt>{label} (raw placeholder)</dt>
              <dd>{formatMetric(value as number | null)}</dd>
            </div>
          {/each}
          {#each [['Input', raw.cost?.input], ['Output', raw.cost?.output], ['Cache read', raw.cost?.cacheRead], ['Cache write', raw.cost?.cacheWrite], ['Total', raw.cost?.total]] as [label, value]}
            <div>
              <dt>{label} cost (raw placeholder)</dt>
              <dd>{formatCost(value as number | null | undefined)}</dd>
            </div>
          {/each}
        </dl>
      {/if}
      {#if call.provider === 'github-copilot'}
        <p class="economics-note">
          These dollar figures do not measure GitHub Copilot subscription charges or premium
          requests.
        </p>
      {/if}
      <dl class="detail-rows">
        <div>
          <dt>{inputCategory ? inputBucketLabels[inputCategory] : 'Input as recorded'}</dt>
          <dd>{ambiguousZero && inputCategory ? 'Unknown' : formatMetric(call.usage.input)}</dd>
        </div>
        <div>
          <dt>{call.economics.policyId ? 'Cache read' : 'Cache read (raw field)'}</dt>
          <dd>
            {ambiguousZero ? 'Unknown' : formatMetric(call.usage.cacheRead)}
          </dd>
        </div>
        <div>
          <dt>{cacheWriteLabel()}</dt>
          <dd>{cacheWriteValue()}</dd>
        </div>
        <div>
          <dt>Cache-read share</dt>
          <dd>
            {share
              ? sharePercent(share.ratio)
              : call.economics.cacheReadRatio === null
                ? ratioValue(null)
                : 'Unknown'}
          </dd>
        </div>
        <div>
          <dt>Cache-write share</dt>
          <dd>{cacheWriteShareValue()}</dd>
        </div>
        <div>
          <dt>
            {inputCategory ? inputShareLabels[inputCategory] : 'Fresh / uncached input share'}
          </dt>
          <dd>{freshRatioValue()}</dd>
        </div>
        {#if showCostComponents && source !== 'copilot'}
          <div>
            <dt>{costCopy.label} component completeness</dt>
            <dd>{call.economics.costCompleteness}</dd>
          </div>
          <div>
            <dt>{costCopy.promptLabel}</dt>
            <dd>{formatCost(call.economics.piPromptCost)}</dd>
          </div>
        {/if}
        {#if showRecordedTotals}
          <div>
            <dt>Reported total tokens</dt>
            <dd>{formatMetric(call.reportedTotalTokens)}</dd>
          </div>
        {/if}
        {#if showCostComponents}
          <div>
            <dt>{costCopy.componentPrefix} input cost</dt>
            <dd>{formatCost(call.cost?.input)}</dd>
          </div>
          <div>
            <dt>{costCopy.componentPrefix} output cost</dt>
            <dd>{formatCost(call.cost?.output)}</dd>
          </div>
          <div>
            <dt>{costCopy.componentPrefix} cache-read cost</dt>
            <dd>{formatCost(call.cost?.cacheRead)}</dd>
          </div>
          <div>
            <dt>{costCopy.componentPrefix} cache-write cost</dt>
            <dd>{formatCost(call.cost?.cacheWrite)}</dd>
          </div>
        {/if}
        {#if showRecordedTotals}
          <div>
            <dt>{costCopy.totalLabel}</dt>
            <dd>{formatCost(call.cost?.total)}</dd>
          </div>
        {/if}
      </dl>
      {#if change}
        <div class="ratio-discontinuity" role="note">
          <b>{cacheShareChangeLabel(change, call.index, comparisonPercent)}</b>
          <p>
            Adjacent-call change: {formatInteger(change.previousPromptTokens)} to
            {formatInteger(change.currentPromptTokens)} prompt tokens; change of
            {cacheShareDeltaLabel(change)} ({change.magnitude}). Method:
            {change.method}.
            {#if change.compactionBefore}Compaction {change.compactionBefore} is nearby context.{/if}
          </p>
          <button type="button" onclick={() => onPinCall(change.previousCallIndex)}>
            Inspect previous call {change.previousCallIndex}
          </button>
        </div>
      {/if}
      {#if economicsExplanationCodes.length > 0}
        <h4>Cache and cost notes</h4>
        <ul class="economics-explanations">
          {#each economicsExplanationCodes as code (code)}
            {@const description = describeEconomicsCode(
              code,
              indexed.analysis.economics.costBasis,
              indexed.analysis.session.source,
            )}
            <li>
              {#if description}<b>{description.title}</b>{#if description.impact}
                  – {description.impact}{/if}
              {:else}<b>Unrecognised cache or cost note</b>. See the code in Technical identifiers.{/if}
            </li>
          {/each}
        </ul>
      {/if}
    </details>

    <details
      class="token-diagnostics"
      use:rememberSection={{ state: sections, key: 'diagnostics' }}
    >
      <summary>Token estimates</summary>
      <dl class="detail-rows">
        <div>
          <dt>Visible context</dt>
          <dd>{formatMetric(call.tokenAnalysis.calculatedVisibleTokens)}</dd>
        </div>
        {#if call.tokenAnalysis.calculatedRequestTokens !== null}
          <div>
            <dt>Known framing</dt>
            <dd>{formatMetric(call.tokenAnalysis.knownFramingOverheadTokens)}</dd>
          </div>
          <div>
            <dt>Calculated request</dt>
            <dd>{formatMetric(call.tokenAnalysis.calculatedRequestTokens)}</dd>
          </div>
          <div>
            <dt>Residual</dt>
            <dd>
              {formatMetric(call.tokenAnalysis.residualTokens)} ({formatPercent(
                call.tokenAnalysis.residualPercent,
              )})
            </dd>
          </div>
        {:else if inputComparison}
          <div>
            <dt>Reported input minus calculated context</dt>
            <dd>
              {formatMetric(inputComparison.reported - inputComparison.reconstructed)} tokens
              {#if inputComparison.reported > 0}({formatPercent(
                  (inputComparison.reported - inputComparison.reconstructed) /
                    inputComparison.reported,
                )} of reported input){/if}
            </dd>
          </div>
        {/if}
        <div>
          <dt>Added tokens</dt>
          <dd>{approximate(call.tokenAnalysis.addedTokens, formatMetric, partialMetrics)}</dd>
        </div>
        <div>
          <dt>Retained tokens</dt>
          <dd>{approximate(call.tokenAnalysis.retainedTokens, formatMetric, partialMetrics)}</dd>
        </div>
        <div>
          <dt>Dropped tokens</dt>
          <dd>{approximate(call.tokenAnalysis.droppedTokens, formatMetric, partialMetrics)}</dd>
        </div>
        <div>
          <dt>Oldest / median live age</dt>
          <dd>
            {formatMetric(call.tokenAnalysis.age.oldestLiveItemAgeCalls)} /
            {formatMetric(call.tokenAnalysis.age.medianLiveItemAgeCalls)} calls
          </dd>
        </div>
      </dl>
      {#if callExplanationCodes.length > 0}
        <h4>Diagnostic explanations</h4>
        <ul class="diagnostics">
          {#each callExplanationCodes as code (code)}
            {@const description = describeTokenDiagnostic(code)}
            <li>
              {#if description}<b>{description.title}</b>{#if description.impact}
                  – {description.impact}{/if}
              {:else}<b>Unrecognised diagnostic</b>. See the code in Technical identifiers.{/if}
            </li>
          {/each}
        </ul>
      {/if}
    </details>

    <details class="call-diagnostics" use:rememberSection={{ state: sections, key: 'estimator' }}>
      <summary>Diagnostics</summary>
      <dl class="detail-rows">
        {#if !call.usage.placeholder}
          <div>
            <dt>Cache write 1h (source detail)</dt>
            <dd>{formatMetric(call.usage.cacheWrite1h)}</dd>
          </div>
          <div>
            <dt>Output accounting</dt>
            <dd>{outputAccountingLabel(call.usage.outputReasoningRelationship)}</dd>
          </div>
          <div>
            <dt>Completion total (including reasoning)</dt>
            <dd>{formatMetric(call.reportedCompletionTokens)}</dd>
          </div>
        {/if}
        <div>
          <dt>Cumulative prompt</dt>
          <dd>{formatMetric(call.cumulativeReportedPromptTokens)}</dd>
        </div>
        <div>
          <dt>Cumulative completion (including reasoning)</dt>
          <dd>{formatMetric(call.cumulativeReportedCompletionTokens)}</dd>
        </div>
        <div>
          <dt>Cumulative reasoning</dt>
          <dd>{formatMetric(call.cumulativeReportedReasoningTokens)}</dd>
        </div>
        <div>
          <dt>Cumulative usage completeness</dt>
          <dd>{call.cumulativeReportedUsageCompleteness}</dd>
        </div>
        <div>
          <dt>Estimate coverage</dt>
          <dd>
            {coverageLabel(
              call.tokenAnalysis.estimateCoverage.completeItems,
              call.tokenAnalysis.estimateCoverage.totalItems,
            )}
            items complete · {formatInteger(call.tokenAnalysis.estimateCoverage.partialItems)} partial
            · {formatInteger(call.tokenAnalysis.estimateCoverage.unavailableItems)} unavailable
          </dd>
        </div>
        {#if call.tokenAnalysis.status !== 'unavailable'}
          <div>
            <dt>Reconciliation status</dt>
            <dd>{call.tokenAnalysis.status}</dd>
          </div>
        {/if}
        <div>
          <dt>Model / tokenizer</dt>
          <dd>
            {#if tokenProfile}
              {tokenProfile.provider} / {tokenProfile.model} · {estimateMethodLabel(
                tokenProfile.method,
              )}
              {#if tokenizerNote(tokenProfile)}<small class="metric-note">
                  {tokenizerNote(tokenProfile)}
                </small>{/if}
            {:else if call.tokenizationProfileId}
              Tokenizer profile unavailable · {call.tokenizationProfileId}
            {:else}
              Unavailable
            {/if}
          </dd>
        </div>
        <div>
          <dt>Token-weighted mean age</dt>
          <dd>
            {approximate(
              call.tokenAnalysis.age.tokenWeightedMeanAgeCalls,
              formatMetric,
              partialMetrics,
            )} calls
          </dd>
        </div>
        <div>
          <dt>Items aged ≥5 / ≥10 / ≥20 calls</dt>
          <dd>
            {formatInteger(call.tokenAnalysis.age.itemsAtLeast5CallsOld)} /
            {formatInteger(call.tokenAnalysis.age.itemsAtLeast10CallsOld)} /
            {formatInteger(call.tokenAnalysis.age.itemsAtLeast20CallsOld)}
          </dd>
        </div>
      </dl>
    </details>

    <details
      class="technical-identifiers"
      use:rememberSection={{ state: sections, key: 'identifiers' }}
    >
      <summary>Technical identifiers</summary>
      <dl class="identifier-list">
        <div>
          <dt>Source record ID</dt>
          <dd>
            <code>{call.sourceRecordId}</code>
            <CopyButton value={call.sourceRecordId} label="source record ID" />
          </dd>
        </div>
        {#if call.tokenizationProfileId}<div>
            <dt>Tokenization profile ID</dt>
            <dd>
              <code>{call.tokenizationProfileId}</code>
              <CopyButton value={call.tokenizationProfileId} label="tokenization profile ID" />
            </dd>
          </div>{/if}
        {#if call.economics.policyId}<div>
            <dt>Economics policy ID</dt>
            <dd>
              <code>{call.economics.policyId}</code>
              <CopyButton value={call.economics.policyId} label="economics policy ID" />
            </dd>
          </div>{/if}
      </dl>
      <dl class="technical-values">
        <div>
          <dt>Stop reason</dt>
          <dd>{call.stopReason ?? 'Unknown'}</dd>
        </div>
        {#if compaction}<div>
            <dt>Compaction before this call</dt>
            <dd>
              {formatInteger(compaction.sourceItemIds.length)} removed ·
              {formatInteger(compaction.retainedItemIds.length)} retained
            </dd>
          </div>
          <div>
            <dt>Compaction ID</dt>
            <dd><code>{compaction.id}</code></dd>
          </div>{/if}
      </dl>
      {#if toolSummaries.length > 0}
        <h4>Tool-call IDs</h4>
        <ul class="tool-identifiers">
          {#each call.toolCallsAfter as tool (tool.id)}
            <li>
              {tool.name} <code>{tool.id}</code>
              <CopyButton value={tool.id} label={`${tool.name} tool-call ID`} />
              {#if tool.failed}<span class="error-mark">failed</span>{/if}
            </li>
          {/each}
        </ul>
      {/if}
      {#if explanationCodes.length > 0}
        <h4>Raw diagnostic codes</h4>
        <ul>
          {#each explanationCodes as code (code)}<li><code>{code}</code></li>{/each}
        </ul>
      {/if}
      {#if economicsExplanationCodes.length > 0}
        <h4>Raw economics codes</h4>
        <ul>
          {#each economicsExplanationCodes as code (code)}<li><code>{code}</code></li>{/each}
        </ul>
      {/if}
    </details>
  </section>
{/if}

<style>
  .call-details {
    color: var(--text);
    min-width: 0;
    max-width: 100%;
    --detail-column-gap: 14px;
    --detail-column-width: min(100%, max(10rem, (100% - var(--detail-column-gap)) / 2));
  }
  header {
    position: sticky;
    top: 0;
    z-index: 2;
    display: flex;
    justify-content: space-between;
    gap: 16px;
    align-items: start;
    margin: -2px 0 8px;
    padding: 4px 0 7px;
    background: var(--surface);
  }
  header div {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  header h3 {
    margin: 0;
    color: var(--text);
    font-size: var(--text-lg);
  }
  header h3:focus {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  header span {
    color: var(--secondary);
    font-size: var(--text-sm);
    overflow-wrap: anywhere;
  }
  header .retry-note {
    display: block;
    margin-top: 2px;
  }
  .essential-metrics,
  .detail-rows,
  .technical-values {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(var(--detail-column-width), 1fr));
    gap: 7px var(--detail-column-gap);
    margin: 0;
  }
  .cache-share,
  .share-value {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 3px 8px;
    overflow-wrap: anywhere;
  }
  .cache-share {
    margin-top: 9px;
    padding-top: 7px;
    border-top: 1px solid var(--separator);
    color: var(--text-strong);
  }
  .share-value {
    margin-left: auto;
    justify-content: flex-end;
    font-variant-numeric: tabular-nums;
  }
  .secondary,
  .comparison {
    font-size: var(--text-sm);
    color: var(--secondary);
  }
  .cache-share.drop {
    padding: 7px 9px;
    border: 0;
    border-left: 3px solid var(--event-warning);
    border-radius: 4px;
    background: color-mix(in srgb, var(--event-warning) 10%, transparent);
  }
  .comparison {
    flex-basis: 100%;
  }
  .comparison button {
    background: none;
    border: none;
    padding: 0;
    color: var(--text-strong);
    font: inherit;
    text-decoration: underline;
    cursor: pointer;
  }
  .cost-explanation p {
    margin: 0;
    overflow-wrap: anywhere;
  }
  .cost-explanation p + p {
    margin-top: 6px;
  }
  .timing-explanation {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  dt {
    color: var(--secondary);
    font-size: var(--text-sm);
  }
  dd {
    margin: 1px 0 0;
    color: var(--text-strong);
    overflow-wrap: anywhere;
  }
  dd small {
    display: block;
    color: var(--secondary);
    font-size: var(--text-sm);
  }
  .change-lists {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(var(--detail-column-width), 1fr));
    gap: 8px var(--detail-column-gap);
    margin-top: 10px;
  }
  .change-lists.single {
    grid-template-columns: minmax(0, 1fr);
  }
  details {
    margin-top: 10px;
    min-width: 0;
  }
  .change-list {
    min-width: 0;
  }
  .change-lists h4 {
    margin-top: 0;
  }
  .change-lists ul {
    list-style: none;
    padding-left: 0;
  }
  .change-lists button {
    width: 100%;
    text-align: left;
  }
  .change-baseline {
    margin: 0 0 6px;
    color: var(--secondary);
    font-size: var(--text-xs);
  }
  summary {
    color: var(--text);
    cursor: pointer;
  }
  .tool-summary {
    margin-top: 10px;
  }
  .tool-list {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    margin-top: 4px;
  }
  .tool-chip {
    display: inline;
    color: var(--secondary);
    font-size: var(--text-sm);
    cursor: default;
  }
  .tool-chip.failed {
    color: var(--error);
  }
  .detail-rows,
  .technical-values {
    margin-top: 8px;
  }
  .economics-note,
  .economics-explanations {
    color: var(--secondary);
    font-size: var(--text-sm);
    line-height: 1.4;
  }
  .economics-note {
    margin: 6px 0;
  }
  .ratio-discontinuity {
    margin-top: 9px;
    padding: 8px 10px;
    border-left: 3px solid var(--event-warning);
    border-radius: 4px;
    background: var(--surface-raised);
    color: var(--text);
    font-size: var(--text-sm);
  }
  .ratio-discontinuity p {
    margin: 4px 0 7px;
    color: var(--text);
  }
  h4 {
    margin: 11px 0 4px;
    color: var(--text);
    font-size: var(--text-sm);
  }
  ul {
    margin: 4px 0 0;
    padding-left: 18px;
    overflow-wrap: anywhere;
  }
  .diagnostics {
    font-size: var(--text-sm);
  }
  .identifier-list {
    display: grid;
    gap: 7px;
    margin: 8px 0 0;
  }
  .identifier-list dd {
    display: grid;
    justify-items: start;
    gap: 4px;
  }
  .tool-identifiers li {
    margin-top: 5px;
  }
  code {
    color: var(--secondary);
    overflow-wrap: anywhere;
    user-select: all;
  }
  button:not(.copy-control button) {
    max-width: 100%;
    overflow-wrap: anywhere;
  }
  .error-mark {
    color: var(--error);
    margin-left: 6px;
  }
</style>
