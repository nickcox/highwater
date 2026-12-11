<script lang="ts">
  import { tick, untrack } from 'svelte';
  let {
    isVisible = true,
    hasSystemOrTools,
  }: {
    isVisible?: boolean;
    hasSystemOrTools: boolean;
  } = $props();

  let container: HTMLDivElement | null = null;
  let trigger: HTMLButtonElement | null = $state(null);
  let popover: HTMLDivElement | null = $state(null);
  let closeButton: HTMLButtonElement | null = $state(null);
  let popoverStyle = $state('');
  let expanded = $state(false);

  $effect(() => {
    if (!isVisible) untrack(() => close(false));
  });
  // Place the popover when it opens and when its content changes.
  $effect(() => {
    void hasSystemOrTools;
    placePopover();
  });

  function placePopover(): void {
    if (!expanded || !trigger || !popover) return;
    const margin = 12;
    // Stay within the session view, which in bb is a side panel narrower than the window.
    const view = trigger.closest('.session-view')?.getBoundingClientRect();
    const minLeft = Math.max(0, view?.left ?? 0) + margin;
    const maxRight = Math.min(window.innerWidth, view?.right ?? window.innerWidth) - margin;
    const width = Math.min(480, Math.max(0, maxRight - minLeft));
    const height = Math.min(popover.scrollHeight, Math.max(0, window.innerHeight - margin * 2));
    const triggerBounds = trigger.getBoundingClientRect();
    const left = Math.max(minLeft, Math.min(triggerBounds.right - width, maxRight - width));
    const below = triggerBounds.bottom + 8;
    const top =
      below + height <= window.innerHeight - margin
        ? below
        : Math.max(margin, triggerBounds.top - height - 8);
    popoverStyle = `left:${Math.round(left)}px;top:${Math.round(top)}px;width:${Math.round(width)}px;max-height:${Math.round(height)}px`;
  }

  function close(restoreFocus = true): void {
    if (!expanded) return;
    expanded = false;
    if (restoreFocus) trigger?.focus();
  }

  function toggleHelp(): void {
    if (expanded) close();
    else {
      expanded = true;
      // Focus the close button so the help is reachable from the keyboard.
      void tick().then(() => closeButton?.focus({ preventScroll: true }));
    }
  }

  // While open, Escape closes the help wherever focus is, before anything else handles it, and a
  // press outside the help or its button closes it.
  $effect(() => {
    if (!expanded) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      event.stopPropagation();
      close();
    };
    const onPointer = (event: PointerEvent) => {
      if (container && !event.composedPath().includes(container)) close(false);
    };
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onPointer, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onPointer, true);
    };
  });
</script>

<svelte:window onresize={placePopover} onscroll={placePopover} />

<div class="chart-help" bind:this={container}>
  <button
    bind:this={trigger}
    type="button"
    class="help-trigger"
    aria-label="Chart help"
    aria-expanded={expanded}
    aria-controls="chart-help-popover"
    title="Chart help"
    onclick={toggleHelp}
  >
    <!-- The Context River header shows one of these labels, depending on its width. -->
    <span class="long-label">Chart help</span><span class="short-label">?</span>
  </button>
  <div
    id="chart-help-popover"
    class="help-popover"
    bind:this={popover}
    role="group"
    aria-labelledby="chart-help-title"
    aria-hidden={!expanded}
    hidden={!expanded}
    style={popoverStyle}
  >
    <div class="help-heading">
      <h3 id="chart-help-title">Chart help</h3>
      <button
        bind:this={closeButton}
        type="button"
        class="help-close"
        aria-label="Close help"
        title="Close (Esc)"
        onclick={() => close()}
      >
        ×
      </button>
    </div>
    <h4>Navigate the river</h4>
    <ul>
      <li>Drag across a range to zoom; scroll horizontally or Shift-drag to pan.</li>
      <li>Use pinch or modifier-wheel zoom; ordinary page scrolling remains available.</li>
      <li>
        Type a call number between the call buttons and press Enter to pin it without changing zoom.
        Use <strong>Previous call</strong> and <strong>Next call</strong> to step one call at a
        time, or <strong>First call</strong> and <strong>Latest call</strong> to jump to either end.
        Use <strong>Previous turn</strong> and <strong>Next turn</strong>, Shift+← / Shift+→ or H /
        L to move between recognised turns. Previous turn goes to the current turn’s start first.
      </li>
      <li>The lifespan list spans the full session; filter or search it to locate an item.</li>
      <li>Use Find in lifespans from Composition to open and focus a selected item's row.</li>
      <li>Escape closes this help first, then clears the selected item, the pin, and Fit all.</li>
    </ul>
    {#if hasSystemOrTools}
      <h4>System and tools</h4>
      <p>
        System instructions and tool declarations can change between calls. Their estimated sizes
        cover those items, not the whole request. Session logs can omit them even when the request
        includes them. Provider-reported input and cost remain independent totals.
      </p>
    {/if}
    <p>
      Ticks on the call axis mark the first call of each recognised turn. Hover a tick for its
      prompt. While any two ticks in view are too close together, only the pinned call’s turn keeps
      its tick; zoom in to show the rest. A band under the call axis and faint lines through the
      River mark the pinned call’s turn.
    </p>
    <h4>Read the scale</h4>
    <p>
      Session scale keeps ribbon heights comparable across calls. Visible calls mode rescales to
      visible columns and interpolated viewport edges, so heights can change while panning or
      zooming. Cached tokens still occupy context capacity.
    </p>
  </div>
</div>

<style>
  .chart-help {
    display: flex;
    align-items: center;
    gap: 6px 12px;
    min-height: var(--toggle-height);
    color: var(--secondary);
    font-size: var(--text-sm);
  }
  .help-trigger {
    cursor: pointer;
    padding: 5px 8px;
    white-space: nowrap;
    border: 1px solid var(--separator);
    border-radius: var(--control-radius);
    color: var(--text);
    background: var(--surface);
    font: inherit;
  }
  .help-trigger:hover {
    background: var(--surface-raised);
  }
  .help-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .help-heading h3 {
    margin: 0;
  }
  .help-close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--control-size);
    height: var(--control-size);
    padding: 0;
    font-size: 18px;
    line-height: 1;
  }
  .help-popover {
    position: fixed;
    z-index: 20;
    left: 12px;
    top: 12px;
    width: min(30rem, calc(100vw - 24px));
    max-height: min(70vh, calc(100vh - 24px));
    overflow: auto;
    overscroll-behavior: contain;
    padding: 14px 16px;
    border: 1px solid var(--control-border);
    border-radius: var(--radius);
    background: var(--surface);
    color: var(--text);
    box-shadow: 0 12px 32px var(--shadow-strong);
    font-size: var(--text-md);
  }
  h3,
  h4 {
    margin: 0 0 6px;
    color: var(--text-strong);
  }
  h3 {
    font-size: var(--text-lg);
  }
  h4 {
    margin-top: 12px;
    font-size: var(--text-sm);
  }
  p {
    margin: 5px 0;
  }
  ul {
    margin: 5px 0;
    padding-left: 20px;
  }
  li + li {
    margin-top: 4px;
  }
</style>
