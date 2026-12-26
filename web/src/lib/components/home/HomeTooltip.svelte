<script lang="ts">
  interface Row {
    name: string;
    colour: string;
    value: string;
  }
  let {
    id,
    heading,
    label,
    total,
    contributions,
    rows,
    anchor,
    container,
    scroller,
    trackWidth,
  }: {
    id: string;
    heading: string;
    label: string;
    total: string;
    contributions: boolean;
    rows: Row[];
    anchor: () => HTMLElement | null | undefined;
    container: HTMLElement;
    scroller: HTMLElement | undefined;
    trackWidth: number;
  } = $props();
  let tip: HTMLDivElement;

  /** Beside the interval when there is room, otherwise above or below it, always on screen. */
  function place() {
    const cell = anchor()?.getBoundingClientRect();
    if (!cell || !tip) return;
    const box = container.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = tip;
    const x = (cell.left + cell.right) / 2 - box.left;
    const leftHalf = x > box.width / 2;
    const beside = (leftHalf ? x : box.width - x) > width + 12;
    const left = beside ? (leftHalf ? x - width - 12 : x + 12) : x - width / 2;
    const top = beside ? cell.top : box.top >= height + 6 ? box.top - height - 6 : cell.bottom + 6;
    tip.style.left = `${Math.max(0, Math.min(box.width - width, left))}px`;
    tip.style.top = `${Math.max(4, Math.min(window.innerHeight - height - 4, top)) - box.top}px`;
  }
  $effect(() => {
    void [heading, total, rows, trackWidth];
    place();
  });
  $effect(() => {
    scroller?.addEventListener('scroll', place);
    return () => scroller?.removeEventListener('scroll', place);
  });
</script>

<svelte:window onscroll={place} onresize={place} />
<div {id} class="tip" role="tooltip" bind:this={tip}>
  <div class="heading">{heading}</div>
  <div class="total"><span>{label}</span><b>{total}</b></div>
  {#if contributions && rows.length}<div class="heading">Contributions</div>{/if}
  {#each rows as row}<div>
      <span><i style:background={row.colour}></i>{row.name}</span><span>{row.value}</span>
    </div>{/each}
</div>

<style>
  .tip {
    position: absolute;
    z-index: 3;
    width: 220px;
    max-width: 100%;
    padding: 8px 10px;
    font-size: var(--text-sm);
    line-height: 18px;
    color: var(--text);
    background: var(--surface-raised);
    border: 1px solid var(--control-border);
    border-radius: var(--control-radius);
    box-shadow: 0 3px 12px var(--shadow);
    pointer-events: none;
  }
  .tip > div:not(.heading) {
    display: flex;
    justify-content: space-between;
    gap: 10px;
  }
  .tip span:last-child {
    white-space: nowrap;
  }
  .tip span:first-child {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .heading {
    color: var(--secondary);
  }
  .total {
    font-weight: 650;
  }
  .total:not(:last-child) {
    border-bottom: 1px solid var(--separator);
    padding-bottom: 4px;
    margin-bottom: 4px;
  }
  i {
    display: inline-block;
    width: 9px;
    height: 9px;
    margin-right: 6px;
    border-radius: var(--radius-small);
  }
</style>
