<script lang="ts">
  import ThreadMentionText from './ThreadMentionText.svelte';
  import { formatThreadMentions, useThreadMentions } from '../thread-mentions';
  const { labels: threadLabels } = useThreadMentions();
  const displayItemLabel: typeof originalDisplayItemLabel = (...args) =>
    formatThreadMentions(originalDisplayItemLabel(...args), $threadLabels);
  import type { ContextItem, IndexedAnalysis } from '../types';
  import { displayItemLabel as originalDisplayItemLabel } from '../item-label';
  import { kindLabel } from '../kind-labels';
  import { latestCompactionForSummary } from '../compaction';
  import {
    coverageLabel,
    formatTokenTurns,
    formatInteger,
    formatMetric,
  } from '../context-river/format';
  import { presenceCount, tokenTurnExposure } from '../context-river/lifespans';
  import { itemPresentAtCall } from '../context-river/reveal';

  let {
    item,
    indexed,
    hoveredCallIndex,
  }: {
    item: ContextItem | null;
    indexed: IndexedAnalysis;
    hoveredCallIndex: number | null;
  } = $props();

  function lifetime(item: ContextItem): string {
    const count = presenceCount(item);
    if (count === 1) return `Call ${item.firstModelCall}`;
    const ranges =
      item.presence.length > 1 ? ` in ${formatInteger(item.presence.length)} ranges` : '';
    return `Calls ${item.firstModelCall}–${item.lastModelCall} · ${formatInteger(count)} calls${ranges}`;
  }

  let call = $derived(
    item && hoveredCallIndex !== null && itemPresentAtCall(item.presence, hoveredCallIndex)
      ? indexed.callByIndex.get(hoveredCallIndex)
      : null,
  );
  let tokens = $derived(
    item && call?.tokenizationProfileId
      ? indexed.itemEstimateByProfile.get(item.id)?.get(call.tokenizationProfileId)?.tokens
      : null,
  );

  let sourceCompactions = $derived(item ? (indexed.compactionBySourceId.get(item.id) ?? []) : []);
  let summaryCompaction = $derived(item ? latestCompactionForSummary(indexed, item.id) : null);
  let lineageText = $derived(
    sourceCompactions.length > 0
      ? `Removed at the compaction before call ${sourceCompactions.map((event) => event.beforeModelCall).join(', ')}`
      : summaryCompaction
        ? `Replaces ${formatInteger(summaryCompaction.sourceItemIds.length)} ${summaryCompaction.sourceItemIds.length === 1 ? 'item' : 'items'} removed at the compaction before call ${summaryCompaction.beforeModelCall}`
        : null,
  );
</script>

{#if item}
  <section class="item-hover-card" aria-label={`Context item ${displayItemLabel(item)}`}>
    <header><span>{kindLabel(item.kind)}</span><strong>{displayItemLabel(item)}</strong></header>
    {#if item.preview?.text}<p class="content-preview">
        <ThreadMentionText text={item.preview.text} />
      </p>{/if}
    {#if item.preview?.truncated}<p class="preview-note">Preview truncated</p>{/if}
    <dl>
      {#if call}
        <div>
          <dt>Tokens at call {call.index}</dt>
          <dd>{formatMetric(tokens)}</dd>
        </div>
      {/if}
      <div>
        <dt>Lifetime</dt>
        <dd>{lifetime(item)}</dd>
      </div>
      <div>
        <dt>Whole-session exposure</dt>
        <dd>{formatTokenTurns(tokenTurnExposure(item))}</dd>
      </div>
      {#if item.tokenTurnsCoverage.coveredCalls < item.tokenTurnsCoverage.totalCalls}
        <div>
          <dt>Token coverage</dt>
          <dd>
            {coverageLabel(
              item.tokenTurnsCoverage.coveredCalls,
              item.tokenTurnsCoverage.totalCalls,
            )}
          </dd>
        </div>
      {/if}
    </dl>
    {#if lineageText}<p class="lineage">{lineageText}</p>{/if}
  </section>
{/if}

<style>
  .item-hover-card {
    min-width: 300px;
    max-width: 360px;
    padding: 10px;
    color: var(--text);
    background: var(--surface);
    border: 1px solid var(--control-border);
    border-radius: var(--radius);
    box-shadow: 0 10px 30px var(--shadow);
  }
  header {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-bottom: 10px;
  }
  header span {
    width: fit-content;
    color: var(--text);
    border: 1px solid var(--separator);
    border-radius: 999px;
    padding: 2px 7px;
    font-size: var(--text-sm);
  }
  header strong {
    color: var(--text-strong);
    overflow-wrap: anywhere;
  }
  dl {
    display: grid;
    gap: 7px;
    margin: 0;
  }
  dl div {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    background: var(--plot);
    border-radius: var(--control-radius);
    padding: 6px 8px;
  }
  dt {
    color: var(--secondary);
    font-size: var(--text-sm);
  }
  dd {
    text-align: right;
    margin: 0;
    color: var(--text-strong);
  }
  p {
    margin: 9px 0 0;
  }
  .content-preview {
    margin: 0 0 9px;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    color: var(--text);
  }
  .preview-note {
    color: var(--secondary);
    font-size: var(--text-sm);
  }
  .lineage {
    border-left: 3px dashed var(--compaction);
    padding-left: 8px;
    color: var(--compaction-text);
  }
</style>
