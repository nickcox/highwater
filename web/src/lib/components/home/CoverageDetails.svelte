<script lang="ts">
  import type { Figures, Details } from '../../api/statistics';
  import { formatCost, formatInteger } from '../../context-river/format';
  import InfoPopover from '../InfoPopover.svelte';
  import { pricedCalls, value } from './figures';
  const id = $props.id();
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
    <dt>{f.missing.prompts && f.prompts ? 'Known prompts' : 'Prompts'}</dt>
    <dd>{f.missing.prompts && !f.prompts ? 'Prompt data missing' : formatInteger(f.prompts)}</dd>
    <dt>Cost per prompt</dt>
    <dd>{value(f, 'perPrompt', true)}</dd>
    {@render count('Model calls', d.calls, true)}
    {@render count('Combined entries', d.combinedEntries)}
    {@render count('Failed attempts', d.failedPlaceholders)}
    {@render count('Sessions missing calls', f.missing.calls)}
    {@render count('Sessions missing prompts', f.missing.prompts)}
  </dl>
  <dl>
    <dt>
      Cost (USD)<InfoPopover id="{id}-cost" label="About Home cost">
        Costs are recorded by the agent or estimated using published provider and API rates. They do
        not necessarily reflect what you paid.
      </InfoPopover>
    </dt>
    <dd>{d.calls ? bounds(d.bounds) : value(f, 'cost')}</dd>
    {@render count('Priced calls', pricedCalls(d), true)}
    {@render count('Not priced', d.noPrice)}
    {@render count('Missing time', d.missingTime)}
    {@render count('Missing usage', d.missingUsage)}
  </dl>
  {#each ['tokens', 'cache'] as key}{@const tokens = key === 'tokens'}{@const s = tokens
      ? d.tokens
      : d.cache}{@const second = tokens ? 'output' : 'cache reads'}
    <dl>
      <dt>{tokens ? 'Tokens' : 'Cache-read share'}</dt>
      <dd>{value(f, tokens ? 'tokens' : 'cacheShare', true)}</dd>
      {#if s.sums}
        {@render count('Input', s.sums[0], true)}
        {@render count(tokens ? 'Output' : 'Cache reads', s.sums[1], true)}
      {/if}
      {@render count('Calls included', s.qualifying, true)}
      {@render count('Missing input only', s.missingInput)}{@render count(
        `Missing ${second} only`,
        s.missingSecond,
      )}{@render count('Missing both', s.missingBoth)}{@render count('Unavailable', s.unavailable)}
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
