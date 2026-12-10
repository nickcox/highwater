<script lang="ts">
  import { tick } from 'svelte';
  import { domRoot } from '../dom-root';
  import type { RiverViewportStatus } from '../context-river/viewport';
  import { stepCallTarget, stepTurnTarget } from '../context-river/viewport';
  import RiverCallJump from './RiverCallJump.svelte';
  import CompactMenu from './CompactMenu.svelte';
  let {
    viewport,
    callIndices,
    turns = [],
    pinnedCallIndex = null,
    onSelectCall = () => {},
    onFitAll,
    onZoomIn,
    onZoomOut,
    isVisible = true,
    compact = false,
  }: {
    viewport: RiverViewportStatus;
    callIndices: number[];
    turns?: { firstCall: number; lastCall: number }[];
    pinnedCallIndex?: number | null;
    onSelectCall?: (index: number) => void;
    onFitAll: () => void;
    onZoomIn: () => void;
    onZoomOut: () => void;
    isVisible?: boolean;
    /** One row: the call controls, with the view controls in a menu. */
    compact?: boolean;
  } = $props();
  let jumpMessage = $state('');
  let noCalls = $derived(callIndices.length === 0);
  let firstCall = $derived(callIndices[0] ?? null);
  let lastCall = $derived(callIndices[callIndices.length - 1] ?? null);
  let previous = $derived(
    viewport.ready ? stepCallTarget(callIndices, pinnedCallIndex, viewport, -1) : null,
  );
  let next = $derived(
    viewport.ready ? stepCallTarget(callIndices, pinnedCallIndex, viewport, 1) : null,
  );
  // Each icon is an SVG path in a 16 × 16 box. Text glyphs such as « and ‹ sit at different
  // heights in different fonts, so they could not be centred in the buttons.
  // The first and latest buttons use an arrow ending at a bar, which media players and chess
  // move lists use for going to the start or end. The turn buttons use double chevrons, which
  // media players use for a step bigger than one.
  const icons = {
    first: 'M2.5 3.5v9M4 8h9.5M8 4 4 8l4 4',
    previousTurn: 'M8 3.5 3.5 8 8 12.5M12.5 3.5 8 8l4.5 4.5',
    previous: 'M10 3.5 5.5 8l4.5 4.5',
    next: 'M6 3.5 10.5 8 6 12.5',
    nextTurn: 'M8 3.5 12.5 8 8 12.5M3.5 3.5 8 8l-4.5 4.5',
    latest: 'M13.5 3.5v9M12 8H2.5M8 4l4 4-4 4',
  };
  // Each button pins its target call, and is disabled when there is none to pin.
  let steps = $derived([
    {
      label: 'First call',
      icon: icons.first,
      target: pinnedCallIndex === firstCall ? null : firstCall,
    },
    ...(turns.length
      ? [
          {
            label: 'Previous turn',
            icon: icons.previousTurn,
            target: stepTurnTarget(turns, pinnedCallIndex, viewport, -1),
            keys: 'Shift+ArrowLeft H',
            hint: 'Shift+← / H',
          },
        ]
      : []),
    {
      label: 'Previous call',
      icon: icons.previous,
      target: previous,
      keys: 'ArrowLeft h',
      hint: '← / h',
    },
    { label: 'Next call', icon: icons.next, target: next, keys: 'ArrowRight l', hint: '→ / l' },
    ...(turns.length
      ? [
          {
            label: 'Next turn',
            icon: icons.nextTurn,
            target: stepTurnTarget(turns, pinnedCallIndex, viewport, 1),
            keys: 'Shift+ArrowRight L',
            hint: 'Shift+→ / L',
          },
        ]
      : []),
    {
      label: 'Latest call',
      icon: icons.latest,
      target: pinnedCallIndex === lastCall ? null : lastCall,
    },
  ]);
  let stepDisabled = $derived(
    steps.map((step) => !viewport.ready || !isVisible || step.target === null),
  );
  const stepButtons: HTMLButtonElement[] = [];
  // A focused button that becomes disabled leaves focus on the page, where the single-letter
  // h and l shortcuts do nothing. Moving focus to another call button keeps them working at
  // the first and last calls: the other button in the same direction if it is still enabled,
  // otherwise one in the opposite direction. The focused button is checked before the buttons
  // update, and the other one is focused after, once it is enabled.
  $effect.pre(() => {
    // Read before any early return, so the effect runs again whenever a button changes.
    const disabled = stepDisabled;
    const focused = stepButtons.findIndex((button) => domRoot(button).activeElement === button);
    if (focused < 0 || !disabled[focused]) return;
    const middle = steps.findIndex((step) => step.label === 'Next call');
    const before = steps
      .map((_, i) => i)
      .slice(0, middle)
      .reverse();
    const after = steps.map((_, i) => i).slice(middle);
    const order = focused < middle ? [...before, ...after] : [...after, ...before];
    void tick().then(() =>
      order
        .map((index) => stepButtons[index])
        .find((b) => !b.disabled)
        ?.focus(),
    );
  });
  // Room for the longest range, so the zoom buttons do not move as the range text changes.
  let rangeWidth = $derived(`Showing ${lastCall ?? 0}–${lastCall ?? 0}`.length);
  let rangeText = $derived(
    noCalls
      ? 'No model calls'
      : !viewport.ready
        ? 'Measuring chart viewport…'
        : viewport.firstVisibleCallIndex === null || viewport.lastVisibleCallIndex === null
          ? 'No calls visible'
          : viewport.firstVisibleCallIndex === firstCall &&
              viewport.lastVisibleCallIndex === lastCall
            ? 'Showing all'
            : viewport.firstVisibleCallIndex === viewport.lastVisibleCallIndex
              ? `Showing call ${viewport.firstVisibleCallIndex}`
              : `Showing ${viewport.firstVisibleCallIndex}–${viewport.lastVisibleCallIndex}`,
  );
</script>

{#snippet stepButton(index: number)}
  {@const step = steps[index]}
  <button
    type="button"
    class="step-call"
    bind:this={stepButtons[index]}
    aria-label={step.label}
    aria-keyshortcuts={step.keys}
    title={step.hint ? `${step.label} (${step.hint})` : step.label}
    disabled={stepDisabled[index]}
    onclick={() => step.target !== null && onSelectCall(step.target)}
  >
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path
        d={step.icon}
        fill="none"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  </button>
{/snippet}

{#snippet viewControls()}
  <span class="range-block">
    <span
      class="range"
      style:min-width="{rangeWidth}ch"
      aria-live="polite"
      data-testid="visible-call-range"
    >
      {rangeText}
    </span>
    <span class="separator" aria-hidden="true"></span>
  </span>
  <span class="zoom-group">
    <button
      type="button"
      aria-label="Zoom out"
      title="Zoom out"
      disabled={!viewport.ready || noCalls || !viewport.canZoomOut}
      onclick={onZoomOut}
    >
      −
    </button>
    <span class="zoom-level" title="Zoom">{viewport.zoomFactor.toFixed(1)}×</span>
    <button
      type="button"
      aria-label="Zoom in"
      title="Zoom in"
      disabled={!viewport.ready || noCalls || !viewport.canZoomIn}
      onclick={onZoomIn}
    >
      +
    </button>
    <button
      type="button"
      aria-label="Fit all calls"
      title="Fit all calls"
      disabled={!viewport.ready || noCalls || viewport.isFitAll}
      onclick={onFitAll}
    >
      Fit all
    </button>
  </span>
{/snippet}

<div class="viewport-navigation" class:compact role="group" aria-label="Context River navigation">
  <div class="call-controls" role="group" aria-label="Call selection">
    {#each steps.slice(0, turns.length ? 3 : 2) as _, index}
      {@render stepButton(index)}
    {/each}
    <RiverCallJump
      {callIndices}
      current={pinnedCallIndex}
      ready={viewport.ready && isVisible}
      showLabel={!compact}
      onJumpToCall={onSelectCall}
      bind:message={jumpMessage}
    />
    {#each steps.slice(turns.length ? 3 : 2) as _, index}
      {@render stepButton(index + (turns.length ? 3 : 2))}
    {/each}
  </div>
  {#if compact}
    <CompactMenu label="Zoom">{@render viewControls()}</CompactMenu>
  {:else}
    <div class="view-controls" role="group" aria-label="Chart zoom">
      {@render viewControls()}
    </div>
  {/if}
  {#if jumpMessage}<p class="jump-message" role="status">{jumpMessage}</p>{/if}
</div>

<style>
  .viewport-navigation {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 6px 12px;
    margin: 8px 0 12px;
    min-width: 0;
  }
  .call-controls,
  .view-controls,
  .range-block,
  .zoom-group {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
  }
  .call-controls {
    flex: none;
    gap: 4px;
  }
  .view-controls {
    margin-inline-start: auto;
  }
  .range {
    text-align: end;
    color: var(--secondary);
    font-size: var(--text-sm);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .separator {
    width: 1px;
    height: 20px;
    margin: 0 4px;
    background: var(--separator);
  }
  .jump-message {
    flex-basis: 100%;
    margin: 0;
    color: var(--secondary);
    font-size: var(--text-sm);
  }
  .step-call {
    width: var(--control-size);
    height: var(--control-size);
    padding: 0;
    flex: 0 0 var(--control-size);
    display: grid;
    place-items: center;
  }
  .step-call svg {
    width: calc(var(--control-size) / 2);
    height: calc(var(--control-size) / 2);
  }
  .zoom-level {
    min-width: 5ch;
    text-align: center;
    color: var(--secondary);
    font-size: var(--text-sm);
    font-variant-numeric: tabular-nums;
  }
  /* The compact layout has no container: it would confine the Zoom menu's stacking order. */
  .viewport-navigation:not(.compact) {
    container-type: inline-size;
  }
  /* The x-axis labels show the visible calls too, so the range is dropped before it would push
     the zoom controls onto a second row. 620px fits sessions of up to 9,999 calls. */
  @container (max-width: 620px) {
    .range-block {
      display: none;
    }
  }
  .compact .separator {
    display: none;
  }
</style>
