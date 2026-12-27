<script lang="ts">
  import type { IndexedAnalysis, TurnDistribution } from '../types';
  import { responseDuration } from './call-timing';
  import type { SessionListItem } from '../api/client';
  import { childSessions, sessionHref } from '../session-links';
  import { formatSessionTime } from '../session-label';
  import { estimateSummary } from '../estimate-quality';
  import { cachePolicy } from '../economics-policy';
  import { copilotTraceNotice } from '../reconstruction';
  import InfoPopover from './InfoPopover.svelte';
  import { describeCostBasis } from '../cost-basis';
  import { agentName } from '../agent-names';
  import { recordedCoverageNote } from '../recorded-usage';
  import {
    sessionCostCopy,
    sessionCostValue,
    sessionCostCoverage,
    sessionCost,
  } from '../cost-assessment';
  import { summarizeInputComparisons } from '../context-river/reported-input';
  import {
    coverageLabel,
    formatInteger,
    formatMetric,
    formatPercent,
    formatSessionCost,
    formatWeight,
  } from '../context-river/format';

  let {
    indexed,
    sessionId = null,
    sessions = [],
    compact = false,
    onInspectCall,
  }: {
    indexed: IndexedAnalysis;
    sessionId?: string | null;
    sessions?: readonly SessionListItem[];
    compact?: boolean;
    onInspectCall?: (index: number) => void;
  } = $props();

  let listed = $derived(sessions.find((candidate) => candidate.id === sessionId));
  let parent = $derived(
    listed?.parentReference
      ? sessions.find((candidate) => candidate.id === listed!.parentReference)
      : undefined,
  );
  let children = $derived(sessionId ? childSessions(sessions, sessionId) : []);
  let forkedFrom = $derived(
    listed?.forkedFromReference
      ? sessions.find((candidate) => candidate.id === listed?.forkedFromReference)
      : undefined,
  );
  const childLabel = (child: SessionListItem) =>
    [child.displayName, child.subagentType, formatSessionTime(child.startedAt)]
      .filter(Boolean)
      .join(' · ');

  let analysis = $derived(indexed.analysis);
  let session = $derived(analysis.session);
  let tokenAnalysis = $derived(analysis.tokenAnalysis);
  let stats = $derived(analysis.userTurnStats);
  let showMax = $derived(
    stats && [stats.calls, stats.costUsd, stats.elapsedMs].some((row) => row.max !== undefined),
  );
  const headingId = $props.id();
  let turnTotal = $derived(
    stats && `${formatInteger(stats.calls.count)} ${stats.calls.count === 1 ? 'turn' : 'turns'}`,
  );
  const calls = (value: number | null) =>
    value?.toLocaleString('en-AU', { maximumFractionDigits: 2 }) ?? 'Unavailable';
  let averageCalls = $derived(calls(stats?.calls.average ?? null));
  let economics = $derived(analysis.economics);
  let nonPlaceholderCalls = $derived(
    analysis.modelCalls.length - session.reportedUsageCoverage.failedAttemptCalls,
  );
  let unknownCachePolicy = $derived(
    analysis.modelCalls.some(
      ({ economics }) => economics.policyId !== null && !cachePolicy(economics.policyId),
    ),
  );
  let partialCacheShare = $derived(
    economics.cacheReadRatio != null && economics.cacheReadEligibleCalls < nonPlaceholderCalls,
  );
  let providers = $derived(
    [...new Set(analysis.modelCalls.map((call) => call.provider).filter(Boolean))].join(', ') ||
      'Unknown',
  );
  // A failed attempt never reached a model; Claude Code names its placeholder "<synthetic>".
  let models = $derived(
    [
      ...new Set(
        analysis.modelCalls
          .filter((call) => !call.usage.placeholder)
          .map((call) => call.model)
          .filter(Boolean),
      ),
    ].join(', ') || 'Unknown',
  );
  let coverage = $derived(tokenAnalysis.itemEstimateCoverage);
  let estimates = $derived(estimateSummary(indexed));
  let traceNotice = $derived(copilotTraceNotice(analysis));
  let costCopy = $derived(describeCostBasis(economics.costBasis, session.source));
  let cacheWritesNotRetained = $derived(
    analysis.modelCalls.some((call) => call.economics.cacheWriteStatus === 'notRetainedByPi'),
  );
  // Framing-based reconciliation only applies to text-only routes; otherwise
  // summarise the approximate comparison the River draws instead.
  let hasReconciliation = $derived(session.reconciliationComparableCalls > 0);
  let inputSummary = $derived(hasReconciliation ? null : summarizeInputComparisons(indexed));
  let costSummary = $derived(session.costSummary);
  let costInfo = $derived(sessionCostCopy(session.source, analysis.modelCalls));
  let cost = $derived(sessionCost(costSummary, costInfo.estimated));
  let costValue = $derived(sessionCostValue(cost, costSummary.unknownCalls > 0));
  let costCoverage = $derived(sessionCostCoverage(costSummary));
  let priceData = $derived(costSummary.priceData);
  let costCoverageNote = $derived(
    session.reportedCostTotal === null ? null : recordedCoverageNote(session.reportedCostCoverage),
  );
  let usageCoverageNote = $derived(
    session.reportedPromptTokens === null
      ? null
      : recordedCoverageNote(session.reportedUsageCoverage),
  );
</script>

{#snippet costMetric()}
  <div class="cost-metric">
    <span>
      {costInfo.label}{#if compact}: <b>{costValue}</b>{/if}<InfoPopover
        id="session-cost-note"
        label="About session cost"
      >
        {costInfo.help}
        {#if costInfo.showPrices}
          <span class="price-source">
            Prices from models.dev {priceData.modelsDevCommit.slice(0, 7)} ({priceData.modelsDevCommittedAt.slice(
              0,
              10,
            )}){#if priceData.amendmentsImportedFrom}, with corrections from model-prices {priceData.amendmentsImportedFrom.slice(
                0,
                7,
              )}{/if}.
          </span>
        {/if}
      </InfoPopover>
    </span>
    {#if !compact}<b>{costValue}</b>{/if}
    {#if costCoverage || (!compact && cost)}
      <small class="metric-note">{[cost?.note, costCoverage].filter(Boolean).join(' · ')}</small>
    {/if}
    {#if costInfo.showSplit && cost?.split}<small class="metric-note">{cost.split}</small>{/if}
  </div>
{/snippet}

<section class="summary" aria-label="Session summary">
  {#if compact}
    <div class="compact-metrics">
      <span>
        {formatInteger(analysis.modelCalls.length)}
        {analysis.modelCalls.length === 1 ? 'call' : 'calls'}
      </span>
      <span>Avg calls per user turn: {averageCalls}</span>
      <span>Peak context: {formatMetric(session.peakCalculatedVisibleTokens)}</span>
      {@render costMetric()}
    </div>
  {:else}
    <div class="primary-metrics">
      <div><span>Model calls</span><b>{formatInteger(analysis.modelCalls.length)}</b></div>
      <div><span>Avg calls per user turn</span><b>{averageCalls}</b></div>
      <div>
        <span>Peak context</span>
        <b>
          {session.peakCalculatedVisibleTokens === null
            ? 'Unknown'
            : formatWeight(session.peakCalculatedVisibleTokens, 'calculatedTokens')}
        </b>
      </div>
      {@render costMetric()}
    </div>
  {/if}

  {#if traceNotice}
    <p class="trace-notice" class:unreadable={traceNotice.unreadable}>
      <strong>{traceNotice.title}</strong>
      <span>{traceNotice.detail}</span>
    </p>
  {/if}

  <div class="session-status">
    <div class={`estimate-level ${estimates.level}`}>
      {estimates.label}<InfoPopover
        id="estimate-quality-note"
        label={`Why are estimates ${estimates.level}?`}
      >
        <p class="estimate-lead">{estimates.lead}</p>
        {#if estimates.reasons.length > 0}<ul class="estimate-reasons">
            {#each estimates.reasons as reason (reason)}<li>{reason}</li>{/each}
          </ul>{/if}
      </InfoPopover>
    </div>
    <details class="session-details" id="session-details">
      <summary class="disclosure" id="session-details-summary">Session details</summary>
      <div class="detail-columns">
        <section>
          <h3>Usage breakdown</h3>
          <dl>
            <div>
              <dt>
                Input tokens<InfoPopover id="input-tokens-note" label="About input tokens">
                  Input tokens summed over every call. Each call sends the whole context again, so
                  most of these are cache reads.
                </InfoPopover>
              </dt>
              <dd>
                {formatMetric(session.reportedPromptTokens)}
                {#if usageCoverageNote}<small class="metric-note">{usageCoverageNote}</small>{/if}
              </dd>
            </div>
            <div>
              <dt>Output tokens</dt>
              <dd>{formatMetric(session.reportedCompletionTokens)}</dd>
            </div>
            <div>
              <dt>Reasoning tokens</dt>
              <dd>
                {#if session.reportedReasoningTokens === null}Not recorded<InfoPopover
                    id="reasoning-tokens-note"
                    label="Why reasoning tokens are not recorded"
                  >
                    {agentName(session.source)} does not record reasoning tokens separately for these
                    calls. Any reasoning is included in the output tokens.
                  </InfoPopover>{:else}{formatMetric(session.reportedReasoningTokens)}{/if}
              </dd>
            </div>
            <div>
              <dt>
                Cache-read share{#if !unknownCachePolicy}<InfoPopover
                    id="cache-read-share-note"
                    label="About cache-read share"
                  >
                    Cache reads as a share of input tokens, including cache writes. Calls included:
                    {coverageLabel(economics.cacheReadEligibleCalls, nonPlaceholderCalls)}. Failed
                    placeholders don’t count. Partial means some other calls lacked usable
                    measurements.
                    {#if session.source === 'opencode'}
                      Only calls with all three recorded input counters qualify.
                    {:else if session.source === 'pi'}
                      The provider and API must also be supported.
                    {:else if session.source === 'vscode-copilot'}
                      Only matched traces record cache reads, not session totals.
                    {:else if session.source === 'codex'}
                      Calls with positive cache writes are excluded.
                    {/if}
                  </InfoPopover>{/if}
              </dt>
              <dd>
                {#if unknownCachePolicy}Unsupported policy{:else}{economics.cacheReadRatio === 0
                    ? '0%'
                    : formatPercent(economics.cacheReadRatio)}{partialCacheShare
                    ? ' · Partial'
                    : ''}{/if}
              </dd>
            </div>
          </dl>
        </section>
        <section>
          <h3>Session metadata</h3>
          <dl>
            <div>
              <dt>Provider</dt>
              <dd>{providers} · recorded by {agentName(session.source)}</dd>
            </div>
            <div>
              <dt>Model</dt>
              <dd>{models}</dd>
            </div>
            {#if session.title}
              <div class="title">
                <dt>Title</dt>
                <dd>{session.title}</dd>
              </div>
            {/if}
            <div>
              <dt>Working directory</dt>
              <dd>{session.workingDirectory ?? 'Unknown'}</dd>
            </div>
            <div>
              <dt>Compactions</dt>
              <dd>{formatInteger(analysis.compactions.length)}</dd>
            </div>
          </dl>
        </section>
        <section class="turn-stats">
          <h3 id={headingId}>
            Per user turn {#if stats}<span>· {turnTotal}</span>{/if}
          </h3>
          {#if stats && stats.calls.count}
            {#snippet values(
              data: TurnDistribution,
              format: (value: number | null) => string,
              metric: string,
            )}
              {#if data.count}
                <td>{format(data.average)}</td><td>{format(data.median)}</td><td>
                  {format(data.p90)}
                </td>
                {#if showMax}
                  {@const target = data.maxFirstCall}
                  {@const value = Number.isFinite(data.max) ? (data.max ?? null) : null}
                  <td>
                    {#if value !== null && onInspectCall && target != null && Number.isSafeInteger(target) && target > 0 && indexed.callByIndex.has(target)}
                      <button
                        type="button"
                        class="maximum"
                        aria-label={`Show turn with maximum ${metric}: ${format(value)}`}
                        onclick={() => onInspectCall?.(target)}
                      >
                        {format(value)}
                      </button>
                    {:else}
                      {format(value)}
                    {/if}
                  </td>
                {/if}
              {:else}
                <td colspan={showMax ? 4 : 3}>Unavailable</td>
              {/if}
            {/snippet}
            <!-- Keyboard users need to focus the region to scroll across the table. -->
            <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
            <div class="table-scroll" role="region" aria-label="User turn statistics" tabindex="0">
              <table aria-labelledby={headingId}>
                <thead>
                  <tr>
                    <td></td><th scope="col" aria-label="Average">
                      <span class="average">Average</span><span class="abbreviated">Avg</span>
                    </th><th scope="col">Median</th>
                    <th scope="col">P90</th>
                    {#if showMax}<th scope="col">Max</th>{/if}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Model calls</th>{@render values(
                      stats.calls,
                      calls,
                      'model calls',
                    )}
                  </tr>
                  <tr>
                    <th scope="row">
                      Cost (USD)<InfoPopover id="turn-cost-note" label="About cost per user turn">
                        Cost includes only fully priced turns and uses the low end of ranges.
                        Subscription API equivalents are not charges.
                        <span class="sample">
                          Cost available for {formatInteger(stats.costUsd.count)} of {turnTotal}.
                        </span>
                      </InfoPopover>
                    </th>{@render values(stats.costUsd, formatSessionCost, 'cost (USD)')}
                  </tr>
                  <tr>
                    <th scope="row">
                      Elapsed time<InfoPopover
                        id="turn-time-note"
                        label="About elapsed time per user turn"
                      >
                        Elapsed time runs from the user request to the completed response, including
                        tool work. Only turns with known times count.
                        <span class="sample">
                          Elapsed time available for {formatInteger(stats.elapsedMs.count)} of {turnTotal}
                          ({formatInteger(stats.estimatedTimes)} estimated).
                        </span>
                      </InfoPopover>
                    </th>{@render values(stats.elapsedMs, responseDuration, 'elapsed time')}
                  </tr>
                </tbody>
              </table>
            </div>
          {:else}
            {stats
              ? 'No user-started turns.'
              : 'User turn statistics unavailable for this analysis.'}
          {/if}
        </section>
      </div>
      <details class="diagnostics">
        <summary class="disclosure">Diagnostics</summary>
        <dl>
          <div>
            <dt>Reported usage completeness</dt>
            <dd>{session.reportedUsageCompleteness}</dd>
          </div>
          <div>
            <dt>Usage policy coverage (complete / partial / missing / unsupported)</dt>
            <dd>
              {formatInteger(economics.usageCompleteness.complete)} complete ·
              {formatInteger(economics.usageCompleteness.partial)} partial ·
              {formatInteger(economics.usageCompleteness.missing)} missing ·
              {formatInteger(economics.usageCompleteness.unsupported)} unsupported
            </dd>
          </div>
          {#if session.reportedCostTotal !== null}
            <div>
              <dt>Cost recorded by {agentName(session.source)} (USD)</dt>
              <dd>
                {formatSessionCost(session.reportedCostTotal)}
                {#if costCoverageNote}<small class="metric-note">{costCoverageNote}</small>{/if}
              </dd>
            </div>
          {/if}
          {#if session.recordsCostComponents !== false && session.source !== 'copilot'}
            <div>
              <dt>
                {costCopy.label} component coverage (complete / partial / missing / unsupported)
              </dt>
              <dd>
                {formatInteger(economics.costCompleteness.complete)} complete ·
                {formatInteger(economics.costCompleteness.partial)} partial ·
                {formatInteger(economics.costCompleteness.missing)} missing ·
                {formatInteger(economics.costCompleteness.unsupported)} unsupported
              </dd>
            </div>
          {/if}
          {#if cacheWritesNotRetained}
            <div>
              <dt>Cache-write limits</dt>
              <dd>
                Some calls do not record cache writes, so a 0 for those calls may hide real writes.
                See each call's audited policy.
              </dd>
            </div>
          {/if}
          {#if tokenAnalysis.fallbackReason}
            <div>
              <dt>Fallback code</dt>
              <dd><code>{tokenAnalysis.fallbackReason}</code></dd>
            </div>
          {/if}
          <div>
            <dt>Estimate coverage (complete / partial / unavailable)</dt>
            <dd>
              {coverageLabel(coverage.completeItems, coverage.totalItems)} complete ·
              {formatInteger(coverage.partialItems)} partial ·
              {formatInteger(coverage.unavailableItems)} unavailable
            </dd>
          </div>
          <div>
            <dt>Calculated token-turns</dt>
            <dd>{formatMetric(session.calculatedTokenTurns)}</dd>
          </div>
          <div>
            <dt>Token-turn exposure coverage</dt>
            <dd>
              {coverageLabel(
                session.calculatedTokenTurnsCoverage.coveredCalls,
                session.calculatedTokenTurnsCoverage.totalCalls,
              )}
            </dd>
          </div>
          {#if hasReconciliation}
            <div>
              <dt>Reconciliation (complete / comparable calls)</dt>
              <dd>
                {formatInteger(session.reconciliationCompleteCalls)} /
                {formatInteger(session.reconciliationComparableCalls)}
              </dd>
            </div>
            <div>
              <dt>Residual median / maximum</dt>
              <dd>
                {formatPercent(session.medianAbsoluteResidualPercent)} /
                {formatPercent(session.maximumAbsoluteResidualPercent)}
              </dd>
            </div>
            <div>
              <dt>Negative residual calls</dt>
              <dd>{formatInteger(session.negativeResidualCalls)}</dd>
            </div>
          {:else if inputSummary}
            <div>
              <dt>Calls where the estimate exceeds reported input</dt>
              <dd>{formatInteger(inputSummary.estimateAboveReportedCalls)}</dd>
            </div>
          {/if}
          <div>
            <dt>Tokenizer methods</dt>
            <dd>
              {Object.entries(tokenAnalysis.tokenizerMethods)
                .map(([method, count]) => `${method}: ${formatInteger(count)}`)
                .join(' · ') || 'None'}
            </dd>
          </div>
        </dl>
        {#if tokenAnalysis.profiles.length > 0}
          <h4>Tokenization profiles</h4>
          <ul class="profiles">
            {#each tokenAnalysis.profiles as profile (profile.id)}
              <li>
                {profile.provider} / {profile.model} · {profile.method} · {profile.tokenizerFamily}
                (v{profile.version}){#if profile.api}
                  · {profile.api}{/if}
              </li>
            {/each}
          </ul>
        {/if}
      </details>
    </details>
  </div>
  {#if parent || forkedFrom || children.length > 0}
    <div class="session-relations">
      {#if parent && sessionId}<p>
          Child session of <a href={sessionHref(parent.id, sessionId)}>{parent.displayName}</a>
        </p>{/if}
      {#if forkedFrom}
        <p>Forked from <a href={sessionHref(forkedFrom.id)}>{forkedFrom.displayName}</a></p>
      {/if}
      {#if children.length > 0}
        <details>
          <summary class="disclosure">
            {formatInteger(children.length)}
            {children.length === 1 ? 'child session' : 'child sessions'}
          </summary>
          <ul>
            {#each children as child (child.id)}
              <li><a href={sessionHref(child.id)}>{childLabel(child)}</a></li>
            {/each}
          </ul>
        </details>
      {/if}
    </div>
  {/if}
</section>

<style>
  .trace-notice {
    border-inline-start: 2px solid var(--border);
    margin: 0;
    padding: 0.35rem 0.65rem;
    font-size: 0.82rem;
  }
  .trace-notice.unreadable {
    border-inline-start-color: var(--warning);
  }
  .trace-notice span {
    display: block;
  }

  .session-relations {
    margin-top: 8px;
    color: var(--secondary);
    font-size: 13px;
  }
  .session-relations p {
    margin: 0 0 4px;
  }
  .session-relations ul {
    margin: 6px 0 0;
    padding-left: 20px;
  }
  .session-relations a {
    color: var(--accent);
  }
  .summary {
    container-type: inline-size;
    margin-top: 16px;
    min-width: 0;
  }
  .compact-metrics {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 0;
    margin: 0 0 4px;
    color: var(--text-strong);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  .cost-metric {
    overflow-wrap: anywhere;
  }
  .compact-metrics > span::after {
    content: '·';
    margin: 0 6px;
    color: var(--secondary);
    font-weight: 400;
  }
  .primary-metrics {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 9px;
  }
  .primary-metrics > div {
    min-width: 0;
    padding: 8px 12px 8px 0;
  }
  .primary-metrics span {
    display: block;
    color: var(--secondary);
    font-size: var(--text-sm);
  }
  .primary-metrics b {
    display: block;
    color: var(--text-strong);
    margin-top: 2px;
    overflow-wrap: anywhere;
    font-variant-numeric: tabular-nums;
  }
  .metric-note {
    display: block;
    color: var(--secondary);
    font-size: var(--text-sm);
    font-weight: normal;
  }
  .session-status {
    margin-top: 8px;
  }
  .session-status::after {
    content: '';
    display: block;
    clear: both;
  }
  .estimate-level {
    float: left;
    display: inline-flex;
    align-items: center;
    margin: 0 16px 0 0;
    color: var(--secondary);
    font-size: var(--text-md);
  }
  .estimate-level.good {
    color: var(--accent);
  }
  .estimate-level.partial {
    color: var(--warning);
  }
  .estimate-level.rough {
    color: var(--error);
  }
  .price-source {
    display: block;
    margin-top: 6px;
    color: var(--secondary);
  }
  .estimate-lead {
    margin: 0;
  }
  .estimate-reasons {
    margin: 8px 0 0;
    padding-left: 18px;
  }
  .estimate-reasons li + li {
    margin-top: 4px;
  }
  .session-details {
    max-width: 100%;
    color: var(--text);
  }
  .session-details > summary {
    float: left;
  }
  .profiles {
    color: var(--secondary);
  }
  summary {
    cursor: pointer;
    width: fit-content;
  }
  .turn-stats {
    grid-column: 1 / -1;
    border-top: 1px solid var(--separator);
    padding-top: 15px;
    min-width: 0;
    font-size: var(--text-sm);
  }
  .table-scroll {
    overflow-x: auto;
  }
  table {
    border-collapse: collapse;
    width: 100%;
    font-variant-numeric: tabular-nums;
  }
  th {
    color: var(--secondary);
    font-weight: normal;
  }
  th,
  td {
    text-align: left;
    padding: 7px 3px 7px 0;
    white-space: nowrap;
  }
  th:last-child,
  td:last-child {
    padding-right: 0;
  }
  .abbreviated {
    display: none;
  }
  @container (width < 40rem) {
    th,
    td {
      padding-right: 7px;
    }
    td,
    .maximum {
      white-space: normal;
    }
  }
  .maximum {
    background: none;
    border: 0;
    padding: 0;
    font: inherit;
    color: inherit;
    text-align: left;
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
  }
  .maximum:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: -1px;
  }
  tbody tr {
    border-top: 1px solid var(--separator);
  }
  tbody tr:last-child > * {
    padding-bottom: 5px;
  }
  thead th {
    padding-top: 3px;
    font-weight: 500;
  }
  h3 span {
    margin-left: 8px;
    font-weight: normal;
    font-size: var(--text-sm);
    color: var(--secondary);
  }
  .sample {
    display: block;
    margin-top: 6px;
  }
  .detail-columns {
    clear: both;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    row-gap: 18px;
    margin-top: 10px;
    padding: 16px;
    background: var(--surface);
    border: 1px solid var(--separator);
    border-radius: var(--radius);
  }
  @container (width < 23rem) {
    .detail-columns {
      padding-inline: 8px;
    }
    .average {
      display: none;
    }
    .abbreviated {
      display: inline;
    }
  }
  @container (min-width: 40rem) {
    .detail-columns {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      --field-spacing: 14px;
    }
    table {
      table-layout: fixed;
    }
    thead tr > :nth-child(-n + 3) {
      width: 25%;
    }
    th,
    td {
      white-space: normal;
      overflow-wrap: anywhere;
    }
  }
  .detail-columns dl {
    gap: 12px 0;
    overflow-wrap: anywhere;
  }
  .detail-columns dl > div {
    padding-inline-end: var(--field-spacing, 6px);
  }
  .title {
    grid-column: 1 / -1;
  }
  h3 {
    margin: 0 0 7px;
    color: var(--text);
    font-size: var(--text-md);
  }
  h4 {
    margin: 10px 0 4px;
    font-size: var(--text-sm);
  }
  dl {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px 14px;
    margin: 0;
  }
  dt {
    color: var(--secondary);
    font-size: var(--text-sm);
  }
  dd {
    margin: 1px 0 0;
    overflow-wrap: anywhere;
    color: var(--text);
  }
  .diagnostics {
    margin-top: 10px;
    padding: 0 12px;
  }
  .diagnostics > dl {
    margin-top: 8px;
  }
  .profiles {
    margin: 0;
    padding-left: 18px;
    font-size: var(--text-sm);
    overflow-wrap: anywhere;
  }
  code {
    overflow-wrap: anywhere;
    color: var(--secondary);
  }
</style>
