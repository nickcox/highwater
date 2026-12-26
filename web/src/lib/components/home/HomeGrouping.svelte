<script lang="ts">
  import type { Home } from '../../state/home.svelte';
  import { dimensions, type Dimension } from '../../api/statistics';
  let { home }: { home: Home } = $props();
</script>

<label>
  Group by <select
    value={home.current.view.group}
    onchange={(e) => home.setView({ group: e.currentTarget.value as Dimension })}
  >
    {#each dimensions as d}<option value={d}>{d[0].toUpperCase() + d.slice(1)}</option>{/each}
  </select>
</label>

<style>
  label {
    font-size: var(--text-sm);
    color: var(--secondary);
  }
  select {
    margin-left: 5px;
    padding-block: 4px;
    padding-right: 32px;
  }
</style>
