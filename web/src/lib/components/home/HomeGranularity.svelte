<script lang="ts">
  import type { Home } from '../../state/home.svelte';
  let { home }: { home: Home } = $props();
  const options = [
    ['day', 'Daily'],
    ['week', 'Weekly'],
    ['month', 'Monthly'],
  ] as const;
</script>

<div class="toggle-group" role="group" aria-label="Chart granularity">
  {#each options as [grain, label]}
    <button
      aria-pressed={home.current.view.grain === grain}
      onclick={() => home.setView({ grain })}
    >
      {label}
    </button>
  {/each}
</div>
