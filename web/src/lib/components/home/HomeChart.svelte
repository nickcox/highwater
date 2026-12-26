<script lang="ts">
  import { untrack } from 'svelte';
  import type { Home } from '../../state/home.svelte';
  import HomePlot from './HomePlot.svelte';
  import HomeBreakdown from './HomeBreakdown.svelte';
  let { home }: { home: Home } = $props();
  let root: HTMLDivElement;
  // Where the chart was on screen when the interval selection last changed.
  let top: number | undefined;

  // Figures above the chart and the list below can change height when the selection changes.
  // Keep enough page height that the browser cannot clamp the scroll position, then scroll by
  // however far the chart moved. Near the top of the page, where there is nothing left to
  // scroll, add the space above the chart instead.
  function select(action: () => void) {
    top = root.getBoundingClientRect().top;
    document.body.style.minHeight = `${window.scrollY + window.innerHeight}px`;
    action();
  }
  function hold() {
    if (top === undefined) return;
    let moved = root.getBoundingClientRect().top - top;
    const margin = parseFloat(root.style.marginTop) || 0;
    const absorbed = Math.min(margin, Math.max(0, moved));
    if (absorbed) {
      root.style.marginTop = `${margin - absorbed}px`;
      moved -= absorbed;
    }
    if (moved) window.scrollBy(0, moved);
    const short = top - root.getBoundingClientRect().top;
    if (short > 0.5) root.style.marginTop = `${margin - absorbed + short}px`;
    if (!home.busy) top = undefined;
  }
  // The space above the chart is only needed while a selection loads. Once the page has scrolled
  // past that much, remove both together so that nothing moves.
  function settle() {
    const margin = parseFloat(root.style.marginTop) || 0;
    if (!margin || top !== undefined || home.busy || window.scrollY < margin) return;
    const target = window.scrollY - margin;
    root.style.marginTop = '';
    window.scrollTo(0, target);
  }
  function release() {
    top = undefined;
    document.body.style.minHeight = '';
    if (root) root.style.marginTop = '';
  }
  $effect(() => {
    void [home.busy, home.status, home.report, home.sessions, home.error];
    untrack(() => {
      hold();
      settle();
    });
  });
  let view = $derived(home.current.view);
  let other = $derived(JSON.stringify({ ...view, selection: undefined }));
  $effect(() => {
    void other;
    return release;
  });
</script>

<!-- A user who scrolls while results load has chosen a new position. Once the content reaches
  the bottom of the window again, the extra page height is no longer needed. -->
<svelte:window
  onwheel={(e) => {
    // A prevented wheel or touch zooms the chart, which does not scroll the page.
    if (!e.defaultPrevented) top = undefined;
  }}
  ontouchmove={(e) => {
    if (!e.defaultPrevented) top = undefined;
  }}
  onkeydown={(e) => {
    if (
      !e.defaultPrevented &&
      ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)
    )
      top = undefined;
  }}
  onscroll={() => {
    settle();
    if (top === undefined && root.parentElement!.getBoundingClientRect().bottom >= innerHeight)
      document.body.style.minHeight = '';
  }}
/>
<!-- Opening or closing coverage above the chart moves it anyway, so drop the added space. -->
<svelte:document
  ontogglecapture={(e) => {
    if (root.contains(e.target as Node)) return;
    top = undefined;
    root.style.marginTop = '';
  }}
/>
<div class="analysis" bind:this={root}>
  <HomePlot {home} {select} />
  <HomeBreakdown {home} />
</div>

<style>
  .analysis {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    background: var(--surface);
    border: 1px solid var(--separator);
    border-radius: var(--radius);
  }
  @container highwater (min-width: 975px) {
    .analysis {
      grid-template-columns: minmax(0, 1.45fr) minmax(395px, 1fr);
    }
  }
</style>
