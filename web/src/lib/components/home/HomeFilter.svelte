<script lang="ts">
  import { untrack } from 'svelte';
  import type { Home } from '../../state/home.svelte';
  import type { Dimension, Choice } from '../../api/statistics';
  import { groupName } from './chart';
  let { home, dimension }: { home: Home; dimension: Dimension } = $props();
  let choices = $state.raw<Choice[]>([]);
  let total = $state(0);
  let selected = $derived(home.current.view.filters[dimension]);
  let page = $derived(home.pages[`choices:${dimension}`]);
  let select: HTMLSelectElement;
  let retained = $state.raw<Choice>();
  function load(offset = 0) {
    select.focus();
    void home.fetchPage({ kind: 'choices', dimension }, offset);
  }
  $effect(() => {
    if (home.chart && !page) untrack(() => void home.fetchPage({ kind: 'choices', dimension }));
  });
  $effect(() => {
    const data = page?.data?.options;
    if (data && page) {
      const previous = untrack(() => choices);
      retained = previous.find((c) => c.ref === selected) ?? untrack(() => retained);
      choices = [...previous.slice(0, page.offset), ...data.items];
      total = data.total;
    }
  });
</script>

<div>
  <select
    bind:this={select}
    aria-label={dimension[0].toUpperCase() + dimension.slice(1)}
    value={selected ?? ''}
    onchange={(e) =>
      home.filter(
        dimension,
        choices.find((c) => c.ref === e.currentTarget.value),
      )}
  >
    <option value="">All {dimension}s</option>
    {#if selected && !choices.some((c) => c.ref === selected)}<option value={selected}>
        {retained?.ref === selected
          ? groupName(dimension, retained)
          : (dimension === 'project' && home.current.projectLabel) || `Selected ${dimension}`}
      </option>{/if}
    {#each choices as c}<option value={c.ref}>
        {groupName(dimension, c)}
      </option>{/each}
  </select>

  {#if page?.error && page.error !== 'staleRevision'}<button onclick={() => load(page?.offset)}>
      Retry {dimension} choices
    </button>{:else if choices.length < total}<button
      disabled={!page?.data}
      onclick={() => load(choices.length)}
    >
      More {dimension}s
    </button>{/if}
</div>

<style>
  select {
    width: 100%;
    padding-right: 32px;
    text-overflow: ellipsis;
  }
</style>
