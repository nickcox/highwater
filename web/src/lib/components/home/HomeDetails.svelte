<script lang="ts">
  import type { Dimension, Figures, Report } from '../../api/statistics';
  import CoverageDetails from './CoverageDetails.svelte';
  import { promptContributions } from './figures';
  import { groupName } from './chart';
  let {
    rows,
    group,
    figures,
    dates,
    selected,
  }: {
    rows: Report['groups']['items'];
    group: Dimension;
    figures: Figures;
    dates: string;
    selected: boolean;
  } = $props();
  // The empty value is the selected interval. References are never empty.
  let choice = $state('');
  let row = $derived(rows.find((r) => r.group.ref === choice) ?? (selected ? undefined : rows[0]));
  // An interval with no matching calls reads No activity, even if some sessions were not read.
  let interval = $derived(
    figures.details.calls ? figures : { ...figures, missing: { ...figures.missing, calls: 0 } },
  );
</script>

<details>
  <summary class="disclosure">Interval and group details</summary>
  {#if selected || rows.length}
    <select
      aria-label="Details for"
      value={row?.group.ref ?? ''}
      onchange={(e) => (choice = e.currentTarget.value)}
    >
      {#if selected}<option value="">Selected interval</option>{/if}
      {#each rows as r}<option value={r.group.ref}>{groupName(group, r.group)}</option>{/each}
    </select>
    <h3>{row ? groupName(group, row.group) : 'Interval'} · {dates}</h3>
    {#if row && (group === 'model' || group === 'provider')}<p>{promptContributions}</p>{/if}
    <CoverageDetails figures={row?.figures ?? interval} />
  {:else}<p>Select an interval to see its details.</p>{/if}
</details>

<style>
  details {
    margin: 10px 14px 0;
    font-size: var(--text-sm);
    overflow-wrap: anywhere;
  }
  select {
    display: block;
    max-width: 100%;
    margin-top: 8px;
    padding-right: 32px;
  }
  h3 {
    font-size: var(--text-md);
    margin: 10px 0 6px;
  }
</style>
