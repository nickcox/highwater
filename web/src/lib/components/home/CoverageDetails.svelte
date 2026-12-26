<script lang="ts">
  import type { Figures, Details } from '../../api/statistics';
  import { formatCost, formatInteger } from '../../context-river/format';
  import { prompts, value } from './figures';
  let { figures: f }: { figures: Figures } = $props();
  let d = $derived(f.details);
  function bounds(b: Details['bounds']) {
    return b ? formatCost(b[0]) + (b[0] === b[1] ? '' : ` to ${formatCost(b[1])}`) : 'Unknown';
  }
</script>

{#snippet count(label: string, n: number, always = false)}{#if n || always}<dt>{label}</dt>
    <dd>{formatInteger(n)}</dd>{/if}{/snippet}

<div class="columns">
  <dl>
    <dt>Active sessions</dt>
    <dd>{formatInteger(f.active)}</dd>
    {@render count('Model calls', d.calls, true)}{@render count(
      'Combined entries',
      d.combinedEntries,
    )}{@render count('Failed placeholders', d.failedPlaceholders)}{@render count(
      'Sessions missing calls',
      f.missing.calls,
    )}{@render count('Sessions missing prompts', f.missing.prompts)}
    <dt>Cost per prompt</dt>
    <dd>{value(f, 'perPrompt', true)}</dd>
    <dt>Denominator</dt>
    <dd>{prompts(f)}</dd>
  </dl>
  <dl>
    <dt>Cost (USD)</dt>
    <dd>{d.calls ? bounds(d.bounds) : value(f, 'cost')}</dd>
    {@render count(
      'Qualifying calls',
      d.recorded.qualifying + d.estimated.qualifying + d.apiEquivalent.qualifying + d.free,
      true,
    )}
    {#each [['Recorded', d.recorded], ['Estimated', d.estimated], ['Subscription API equivalent', d.apiEquivalent]] as const as [label, charge]}{#if charge.qualifying}<dt>
          {label}
        </dt>
        <dd>{formatInteger(charge.qualifying)} · {bounds(charge.bounds)}</dd>{/if}{/each}
    {@render count('Free', d.free)}{@render count('Missing time', d.missingTime)}{@render count(
      'Missing usage',
      d.missingUsage,
    )}{@render count('No price', d.noPrice)}
  </dl>
  {#each ['tokens', 'cache'] as key}{@const tokens = key === 'tokens'}{@const s = tokens
      ? d.tokens
      : d.cache}{@const second = tokens ? 'output' : 'cache reads'}
    <dl>
      <dt>{tokens ? 'Tokens' : 'Cache-read share'}</dt>
      <dd>{value(f, tokens ? 'tokens' : 'cacheShare', true)}</dd>
      {@render count('Qualifying calls', s.qualifying, true)}{#if s.sums}{@render count(
          'Input',
          s.sums[0],
          true,
        )}{@render count(tokens ? 'Output' : 'Cache reads', s.sums[1], true)}{/if}{@render count(
        'Missing input only',
        s.missingInput,
      )}{@render count(`Missing ${second} only`, s.missingSecond)}{@render count(
        'Missing both',
        s.missingBoth,
      )}{@render count('Unavailable', s.unavailable)}
    </dl>{/each}
</div>

<style>
  .columns {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 245px), 1fr));
    gap: 12px;
  }
  dl {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-content: start;
    gap: 6px;
    margin: 0;
    padding: 10px;
    background: var(--surface);
    border-radius: var(--radius);
  }
  dd {
    margin: 0;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  dt:first-child,
  dt:first-child + dd {
    font-weight: bold;
  }
</style>
