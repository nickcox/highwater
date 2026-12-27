<script lang="ts">
  import { tick, untrack, type Snippet } from 'svelte';
  import type SessionBrowser from '../SessionBrowser.svelte';
  import type { Home } from '../../state/home.svelte';
  import type { Listing } from '../../state/home-prompts';
  import { errors } from '../../api/statistics';
  import HomeControls from './HomeControls.svelte';
  import HomeChart from './HomeChart.svelte';
  import HomeSessions from './HomeSessions.svelte';
  let {
    home,
    listing,
    open,
    catalogue,
    browser,
  }: {
    catalogue: Snippet;
    browser?: SessionBrowser;
    home: Home;
    listing: Listing;
    open: (id: string) => void;
  } = $props();
  let panel: HTMLElement;
  let status: HTMLElement;
  let warningHeight = $state(0);
  let retry = $state<HTMLButtonElement>();
  $effect.pre(() => {
    if (home.offline || document.activeElement !== retry) return;
    if (sessions) sessions.focusSearch();
    else if (browser) browser.focusSearch();
    else panel.focus({ preventScroll: true });
  });
  let change = 0;
  $effect.pre(() => {
    const deliberate = change !== home.viewChange;
    if (!home.busy) change = home.viewChange;
    const waiting = Object.entries(home.pages).some(
      ([key, page]) => key.startsWith('children:') && !page.data && !page.error,
    );
    if (!panel) return;
    status.style.height =
      home.busy && !home.status ? `${status.getBoundingClientRect().height}px` : '';
    const finished =
      home.status?.status === 'disabled' ||
      (!home.busy && home.status?.status === 'complete' && !waiting);
    if ((deliberate && !home.busy) || home.error || finished) panel.style.minHeight = '';
    else if (home.busy) panel.style.minHeight = `${panel.getBoundingClientRect().height}px`;
  });
  let sessions = $state<HomeSessions>();
  let useCatalogue = $state<boolean>();
  let retained = untrack(() => !!home.current.catalogue);
  let showButton = $state<HTMLButtonElement>();
  const ready = $derived(!!home.report || home.error === 'invalidSearch');
  $effect.pre(() => {
    // Leave an existing list mounted during a refresh. On first load, wait for the
    // response or the slow request timer before offering a search field.
    if (home.busy && (!home.slow || useCatalogue !== undefined)) return;
    if (!ready) {
      if (sessions?.hasFocus() || document.activeElement === showButton)
        void tick().then(() => browser?.focusSearch());
      useCatalogue = true;
    } else {
      retained ||= untrack(() => !!browser?.inUse());
      useCatalogue = retained;
    }
  });
  async function showSelection() {
    if (!browser || !ready) return;
    const text = browser.snapshot().search;
    retained = false;
    useCatalogue = false;
    home.current = { ...home.current, catalogue: undefined };
    if (text !== home.current.list.text) home.setList({ text });
    await tick();
    sessions?.focusSearch();
  }
  function cancel(event: Event) {
    if (
      event instanceof KeyboardEvent &&
      !['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)
    )
      return;
    home.pendingScroll = 0;
    sessions?.cancelFocus();
  }
  $effect(() => {
    const scroll = home.pendingScroll;
    if (!scroll || (useCatalogue ? !listing.sessions.length : !home.sessions)) return;
    const { expanded } = home.current;
    const settled = useCatalogue || home.listSettled;
    const waiting = expanded.some((id) => {
      const page = home.pages[`children:${id}`];
      // A provisional page may not include the parent or its matching children yet.
      if (!settled) return !page?.data?.sessions?.items.length;
      return page && !page.data && !page.error;
    });
    if (
      waiting ||
      (!settled && document.documentElement.scrollHeight - window.innerHeight < scroll)
    )
      return;
    home.pendingScroll = 0;
    window.scrollTo(0, scroll);
  });
</script>

<svelte:window onwheel={cancel} ontouchmove={cancel} onpointerdown={cancel} onkeydown={cancel} />
<div class="connection" role="status" bind:clientHeight={warningHeight}>
  {#if home.offline}
    <div>
      Figures and sessions may be out of date. <button
        bind:this={retry}
        onclick={() => home.retry()}
      >
        Retry
      </button>
    </div>
  {/if}
</div>
<section
  bind:this={panel}
  aria-label="Home"
  tabindex="-1"
  style:margin-bottom={warningHeight ? `${warningHeight + 12}px` : undefined}
>
  <div bind:this={status} role="status">
    {#if home.error}{errors[home.error]}
      <button onclick={() => home.retry()}>Retry statistics</button>
    {/if}
    {#if home.status?.progress.unavailable}
      Unavailable sessions: {home.status.progress.unavailable}.{/if}
    {#if home.status?.progress.conflicts}
      Conflicting session references: {home.status.progress.conflicts}.{/if}
  </div>
  {#if home.status?.status !== 'disabled'}
    <HomeControls {home} />
    <HomeChart {home} />
  {/if}
  {#if useCatalogue && listing.sessions.length}
    <div class="catalogue-title">
      <h2>All sessions · all dates</h2>
      {#if ready || (home.busy && showButton)}<button
          bind:this={showButton}
          aria-disabled={!ready}
          onclick={showSelection}
        >
          Show sessions in selection
        </button>{/if}
    </div>
    <div class="catalogue">{@render catalogue()}</div>
  {:else if useCatalogue === false}
    <HomeSessions bind:this={sessions} {home} {listing} {open} />
  {/if}
</section>

<style>
  .connection {
    position: fixed;
    inset: auto 12px 12px;
    z-index: 10;
    width: fit-content;
    margin-inline: auto;
  }
  .connection div {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 12px;
    background: var(--surface-raised);
    border: 1px solid var(--warning);
    border-radius: 8px;
  }
  .catalogue {
    /* Keep room below the search field when a query returns few rows. */
    min-height: min(60vh, 400px);
  }
  .catalogue-title {
    min-height: 36px;
    padding-top: 10px;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
  }
  .catalogue-title button {
    font-size: var(--text-sm);
    padding-inline: 6px;
  }
  .catalogue-title h2 {
    margin: 0;
    font-size: var(--text-lg);
  }
  [role='status'] {
    overflow: hidden;
  }
  section {
    margin-top: 16px;
    display: grid;
    align-content: start;
    overflow-anchor: none;
    gap: 12px;
    grid-template-columns: minmax(0, 1fr);
    overflow-wrap: anywhere;
  }
</style>
