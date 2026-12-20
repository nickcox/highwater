<script lang="ts">
  let {
    label,
    direction,
    ids,
    itemLabel,
    onSelectItem,
  }: {
    label: string;
    direction: 'predecessor' | 'successor';
    ids: string[];
    itemLabel: (id: string) => string;
    onSelectItem: (id: string) => void;
  } = $props();
  let expanded = $state(false);
</script>

{#snippet buttons()}
  {#each ids as id}
    {@const name = itemLabel(id)}
    <button
      type="button"
      aria-label={`Select ${direction} ${name}`}
      onclick={() => onSelectItem(id)}
    >
      {name}
    </button>
  {/each}
{/snippet}

{#if ids.length > 3}
  <details bind:open={expanded}>
    <summary>{label} ({ids.length})</summary>
    {#if expanded}<div class="relations">{@render buttons()}</div>{/if}
  </details>
{:else if ids.length}
  <div class="relations"><span>{label}</span>{@render buttons()}</div>
{/if}

<style>
  summary {
    color: var(--text);
    cursor: pointer;
  }
  details .relations {
    margin-top: 5px;
  }
  .relations {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 5px;
  }
  span {
    color: var(--secondary);
    font-size: var(--text-sm);
  }
  button {
    max-width: 100%;
    overflow-wrap: anywhere;
    text-align: left;
  }
</style>
