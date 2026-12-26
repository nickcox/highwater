<script lang="ts">
  import { flushSync, tick, untrack } from 'svelte';
  import type { Home } from '../../state/home.svelte';
  import { errors, type Dimension, type Grain, type Metric } from '../../api/statistics';
  import { activePalette } from '../../theme/controller';
  import HomeGranularity from './HomeGranularity.svelte';
  import HomeTooltip from './HomeTooltip.svelte';
  import { dates } from './dates';
  import { metrics } from './figures';
  import {
    axisDate,
    defaultPage,
    fittedInterval,
    intervalValue,
    mark,
    narrowestInterval,
    pageLimit,
    pageOffset,
    seriesColour,
    seriesName,
    tickLabel,
    ticks,
    weekday,
    zoomInterval,
    type Interval,
  } from './chart';
  import { zoomGestures } from './zoom';

  let { home, select }: { home: Home; select: (action: () => void) => void } = $props();
  const tipId = $props.id();
  // The narrowest interval that is comfortable to tap.
  const wideInterval = 26;

  interface Shown {
    chart: NonNullable<Home['chart']>;
    metric: Metric;
    group: Dimension;
    grain: Grain;
    key: string;
  }
  let view = $derived(home.current.view);
  let key = $derived(JSON.stringify([view.dates, view.grain, view.filters]));
  // The last published page stays on screen while its replacement loads, so a refresh neither
  // moves the page nor drops focus.
  let shown = $state.raw<Shown>();
  let pending: number | undefined;
  let held = false;
  // The chosen interval width when zoomed in, or null to fit the chart to its panel.
  let intervalWidth = $state<number | null>(null);
  // Other dates or another granularity give other intervals, so the zoom starts again.
  let zoomedDates = '';
  // A chosen latest page is Infinity, so that it keeps up as the range grows.
  const follow = (offset: number, total: number) =>
    offset + pageLimit >= total ? Infinity : offset;
  // Only the user's actions choose a page. The visit keeps the choice for Back, and until there
  // is one, each chart gets the default page.
  function choosePage(offset: number) {
    // The old chart stays up while another range loads, and its pages do not apply to that one.
    if (shown?.key === key) home.current.chartPage = follow(offset, shown.chart.total);
  }
  // The effect below runs while the component is still being set up, so what it uses comes first.
  let hovered = $state<string>();
  let focused = $state<string>();
  let plot = $state<HTMLDivElement>();
  $effect.pre(() => {
    const chart = home.chart;
    const busy = home.busy;
    const current = home.fresh('chart');
    const failed = home.pages.chart?.error;
    untrack(() => {
      if (!chart) {
        if (!busy) {
          shown = undefined;
          // Otherwise the next chart would open a tooltip before there is a chart to place it in.
          hovered = focused = undefined;
        }
        return;
      }
      if (!current) return;
      let wanted = home.current.chartPage;
      if (wanted !== undefined) wanted = follow(wanted, chart.total);
      // The total may have changed since an earlier page was chosen, so move to the page that
      // now holds its middle. The oldest page stays the oldest.
      if (wanted && wanted !== Infinity) wanted = pageOffset(wanted + pageLimit / 2, chart.total);
      home.current.chartPage = wanted;
      const target =
        wanted === undefined
          ? defaultPage(chart.total, view.selection.interval, chart.range, view.grain)
          : Math.min(wanted, pageOffset(Infinity, chart.total));
      // An automatic refresh returns the first page, so the page to show is asked for again.
      // Keep what is on screen until it arrives, unless its request failed.
      if (chart.offset !== target && !failed) {
        if (home.pages.chart?.offset !== target || home.pages.chart.data)
          void home.fetchPage({ kind: 'chart' }, target, false);
        return;
      }
      // Replacing the focused interval would drop focus, so note that the chart had it.
      held ||= !!plot?.contains(document.activeElement);
      const dated = JSON.stringify([view.dates, view.grain]);
      if (dated !== zoomedDates) {
        zoomedDates = dated;
        intervalWidth = null;
      }
      shown = { chart, metric: view.metric, group: view.group, grain: view.grain, key };
    });
  });

  let items = $derived(shown?.chart.items ?? []);
  let series = $derived(shown?.chart.series ?? []);
  let metric = $derived(shown?.metric ?? view.metric);
  let group = $derived(shown?.group ?? view.group);
  let grain = $derived(shown?.grain ?? view.grain);
  // An older page beside newer figures is still loading, unless its request failed.
  let busy = $derived(
    home.busy || (!!shown && shown.chart !== home.chart && !home.pages.chart?.error),
  );
  let ratio = $derived(metric === 'perPrompt' || metric === 'cacheShare');
  let contributions = $derived(
    metric === 'perPrompt' && (group === 'model' || group === 'provider'),
  );
  let scale = $derived(
    ticks(
      items.map((i) => i.figures[metric]),
      metric,
    ),
  );
  let max = $derived(scale[0]);
  let title = $derived(
    `${metric === 'cost' ? 'Cost' : metrics[metric]} ${ratio ? 'over time' : `by ${group}`}`,
  );
  let line = $derived(
    items
      .map((item, i) => {
        const n = item.figures[metric];
        if (n === null) return '';
        const start = i && items[i - 1].figures[metric] !== null ? 'L' : 'M';
        return `${start}${i + 0.5} ${100 - (n / max) * 100}`;
      })
      .join(''),
  );
  let selection = $derived(view.selection);
  let selected = $derived(selection.interval);
  let selectedDates = $derived.by(() => {
    if (selection.undated) return 'Undated';
    if (!selected) return '';
    const found =
      items.find((i) => i.interval.start === selected)?.interval ??
      (home.report?.selected?.start === selected ? home.report.selected : undefined);
    return dates(found ?? { start: selected, end: selected });
  });

  // Intervals are identified by their first date, so focus and the tooltip survive a refresh.
  let roving = $state<string>();
  let stop = $derived(
    [roving, selected, items[items.length - 1]?.interval.start].find((start) =>
      items.some((i) => i.interval.start === start),
    ),
  );
  let inspected = $derived(items.find((i) => i.interval.start === (hovered ?? focused)));
  let touched = false;

  let chartElement = $state<HTMLDivElement>();
  let scroller = $state<HTMLDivElement>();
  let track = $state<HTMLDivElement>();
  let width = $state(0);
  let room = $state(0);
  let fitted = $derived(fittedInterval(room, items.length));
  let zoomed = $derived(!!items.length && intervalWidth !== null && intervalWidth > fitted);
  // Offer wider intervals only if that would at least double their width.
  let zoomable = $derived(zoomed || (!!items.length && fitted * 2 <= wideInterval));
  let zoomButton = $state<HTMLButtonElement>();
  let zoomLabel = $derived(zoomed ? 'Fit to width' : 'Widen intervals and scroll');
  let dense = $derived(width / items.length < 14);

  function cell(start: string | undefined) {
    return start ? plot?.querySelector<HTMLElement>(`[data-interval="${start}"]`) : null;
  }
  function focusCell(start: string, inspect = false, scroll = true) {
    roving = start;
    // Keys pressed after a click show the tooltip, although focus does not become visible.
    if (inspect) focused = start;
    const element = cell(start);
    element?.focus({ preventScroll: true });
    if (scroll) element?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function turn(offset: number) {
    choosePage(offset);
    void home.fetchPage({ kind: 'chart' }, offset);
  }
  // Move to an interval by its position in the whole range, loading its page if necessary.
  function move(position: number) {
    if (!shown) return;
    const { offset, total } = shown.chart;
    const next = Math.max(0, Math.min(total - 1, position));
    const item = items[next - offset];
    pending = item ? undefined : next;
    // The latest key press wins over a page that is still loading.
    if (item) choosePage(offset);
    if (item) focusCell(item.interval.start, true);
    else turn(pageOffset(next, total));
  }
  function keydown(event: KeyboardEvent, index: number) {
    if (event.key === 'Escape') {
      hovered = focused = undefined;
      return;
    }
    const position = (shown?.chart.offset ?? 0) + index;
    const next = {
      ArrowLeft: position - 1,
      ArrowRight: position + 1,
      Home: 0,
      End: Infinity,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    hovered = undefined;
    move(next);
  }

  // The scroller's own scroll width can lag behind a change of width, because date labels placed
  // for the previous width stretch it until they are placed again.
  const trackWidth = () => track!.getBoundingClientRect().width;
  // The last scroll position asked for, and what the browser made of it after rounding. Zooming
  // from the rounded one at each small step would let the point under the pointer drift.
  let placed: { asked: number; got: number } | undefined;
  const scrolled = () =>
    scroller!.scrollLeft === placed?.got ? placed.asked : scroller!.scrollLeft;
  function scrollChart(left: number) {
    const asked = Math.max(0, Math.min(left, trackWidth() - scroller!.clientWidth));
    scroller!.scrollLeft = asked;
    placed = { asked, got: scroller!.scrollLeft };
  }
  // Scroll to the selected interval, or else to the latest.
  function reveal() {
    if (!scroller) return;
    const index = items.findIndex((i) => i.interval.start === selected);
    scrollChart(
      index < 0
        ? Infinity
        : ((index + 0.5) * trackWidth()) / items.length - scroller.clientWidth / 2,
    );
  }
  function toggleZoom() {
    intervalWidth = zoomed ? null : wideInterval;
    flushSync();
    reveal();
  }
  function grab(clientX: number) {
    const element = scroller!;
    const { left } = element.getBoundingClientRect();
    const offset = (x: number) => Math.max(0, Math.min(element.clientWidth, x - left));
    const point = (scrolled() + offset(clientX)) / trackWidth();
    const start = Math.max(fitted, intervalWidth ?? 0);
    return (factor: number, x: number) => {
      intervalWidth = zoomInterval(start, factor, fitted);
      flushSync();
      scrollChart(point * trackWidth() - offset(x));
    };
  }
  $effect(() => {
    if (chartElement) return zoomGestures(chartElement, grab);
  });
  // The button hides when there is nothing left for it to do. Keep focus in the chart.
  $effect.pre(() => {
    if (zoomable || !untrack(() => zoomButton && document.activeElement === zoomButton)) return;
    void tick().then(() => stop && focusCell(stop, false, false));
  });

  // Show the latest intervals, or the selected one, when a different page or range appears.
  let positioned = '';
  $effect(() => {
    const current = shown;
    // A chart that returns after being removed is positioned again.
    if (!scroller) positioned = '';
    if (!current || !scroller || !width) return;
    untrack(() => {
      const next = `${current.key}|${current.chart.offset}`;
      const item =
        pending === undefined ? undefined : current.chart.items[pending - current.chart.offset];
      if (next !== positioned) {
        positioned = next;
        reveal();
      }
      if (item) pending = undefined;
      const lost = held && document.activeElement === document.body;
      const start = lost || (item && held) ? (item?.interval.start ?? stop) : undefined;
      held = false;
      // Scroll for a key press that waited for its page, but not after an automatic refresh.
      if (start) void tick().then(() => focusCell(start, !!item, !!item));
    });
  });

  function choose(interval: Interval) {
    if (shown?.key !== key) return;
    roving = interval.start;
    if (touched) hovered = interval.start;
    // Selecting or clearing keeps the page on screen.
    choosePage(shown.chart.offset);
    select(() => home.toggle({ interval: interval.start }));
  }
  function clear() {
    const start = items.some((i) => i.interval.start === selected) ? selected : stop;
    if (start) focusCell(start);
    if (shown) choosePage(shown.chart.offset);
    select(() => home.toggle(selection));
  }
  let monthly = $derived(grain === 'month');
  let years = $derived(
    items[0]?.interval.start.slice(0, 4) !== items[items.length - 1]?.interval.end.slice(0, 4),
  );
  let edge = $derived(years ? 38 : 22);
  let labels = $derived.by(() => {
    const n = items.length;
    if (!n || !width) return [];
    const count = Math.min(n, Math.max(2, Math.floor((width - edge) / (years ? 98 : 72))));
    return Array.from({ length: count }, (_, j) => {
      const i = Math.round((j * (n - 1)) / Math.max(1, count - 1));
      return {
        text: axisDate(items[i].interval.start, monthly, years),
        left: Math.max(edge, Math.min(width - edge, ((i + 0.5) * width) / n)),
      };
    });
  });
  function heading(interval: Interval) {
    const day = interval.start === interval.end ? `${weekday(interval.start)} ` : '';
    return day + dates(interval);
  }
  let rows = $derived(
    series.flatMap((s, j) => {
      const figures = inspected?.groups[j];
      if (!figures?.details.calls) return [];
      return {
        name: seriesName(group, s),
        colour: seriesColour($activePalette, j),
        value: intervalValue(figures, metric),
      };
    }),
  );
  let unknown = $derived(items.some((i) => mark(i.figures, metric) === 'unknown'));
  let page = $derived(home.pages.chart);
</script>

<svelte:window
  onpointerdown={(e) => {
    if (!(e.target instanceof Node && plot?.contains(e.target))) hovered = undefined;
  }}
/>
<section class="chart" aria-label={title} aria-busy={busy}>
  <div class="head">
    <h2>{title}</h2>
    <div class="controls">
      <!-- Keeps its space while hidden, so that zooming never wraps the line and moves the chart. -->
      {#if items.length}<button
          class="zoom"
          class:zoomed
          class:unused={!zoomable}
          aria-label={zoomLabel}
          title={zoomLabel}
          bind:this={zoomButton}
          onclick={toggleZoom}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
          >
            <circle cx="6.5" cy="6.5" r="5" />
            <path d="M10 10l4.5 4.5M4 6.5h5" />{#if !zoomed}<path d="M6.5 4v5" />{/if}
          </svg>
        </button>{/if}
      <HomeGranularity {home} />
    </div>
  </div>
  {#if !shown}
    <div class="empty">{home.error ? 'Unavailable' : 'Loading…'}</div>
  {:else if !items.length}
    <div class="empty">No dated activity</div>
  {:else}
    <ul class="legend">
      {#if ratio}<li>
          <span class="swatch overall"></span>Overall {metrics[metric].toLowerCase()}
        </li>{:else}{#each series as s, j}<li>
            <span class="swatch" style:background={seriesColour($activePalette, j)}></span>
            {seriesName(group, s)}
          </li>{:else}<li>No matching calls</li>{/each}{/if}
      {#if unknown}<li>
          {#if dense}<span class="swatch bar-mark"></span>{:else}?{/if} Unknown
        </li>{/if}
    </ul>
    <div class="timeline" bind:this={chartElement}>
      <div class="axis" aria-hidden="true">
        {#each scale as n}<span style:top={`${100 - (n / max) * 100}%`}>
            {tickLabel(n, metric)}
          </span>{/each}
      </div>
      <div class="scroller" bind:this={scroller} bind:clientWidth={room}>
        <div
          class="track"
          bind:this={track}
          style:min-width={`${items.length * (intervalWidth ?? narrowestInterval)}px`}
          bind:clientWidth={width}
        >
          <div
            class="plot"
            class:dense
            role="group"
            aria-label={`${title}. Use the arrow, Home and End keys to move, then Enter or Space to select.`}
            bind:this={plot}
            onpointerdown={(e) => (touched = e.pointerType === 'touch')}
            onpointerleave={(e) => {
              if (e.pointerType !== 'touch') hovered = undefined;
            }}
            onfocusout={(e) => {
              if (!plot?.contains(e.relatedTarget as Node | null)) focused = undefined;
            }}
          >
            {#each scale as n}<div
                class="guide"
                style:top={`${100 - (n / max) * 100}%`}
              ></div>{/each}
            {#if ratio}<svg
                viewBox={`0 0 ${items.length} 100`}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path d={line} />
              </svg>{/if}
            {#each items as item, i (item.interval.start)}
              {@const start = item.interval.start}
              {@const kind = mark(item.figures, metric)}
              {@const n = item.figures[metric]}
              <button
                class="cell"
                class:inspecting={inspected === item}
                data-interval={start}
                data-mark={kind}
                tabindex={stop === start ? 0 : -1}
                aria-pressed={selected === start}
                aria-label={`${heading(item.interval)}, ${intervalValue(item.figures, metric)}`}
                aria-describedby={inspected === item ? tipId : undefined}
                onclick={() => choose(item.interval)}
                onkeydown={(e) => keydown(e, i)}
                onpointerenter={(e) => {
                  if (e.pointerType !== 'touch') hovered = start;
                }}
                onfocus={(e) => {
                  roving = start;
                  if (e.currentTarget.matches(':focus-visible')) focused = start;
                }}
              >
                {#if kind === 'unknown'}<span class="unknown">?</span>
                {:else if ratio && n !== null}<span class="dot" style:bottom={`${(n / max) * 100}%`}
                  ></span>
                {:else if kind === 'zero'}<span class="zero"></span>
                {:else if n !== null}{#each item.groups as part, j}{#if part[metric]}<span
                        class="segment"
                        style:height={`${(part[metric]! / max) * 100}%`}
                        style:background={seriesColour($activePalette, j)}
                      ></span>{/if}{/each}{/if}
              </button>
            {/each}
          </div>
          <div class="dates" aria-hidden="true">
            {#each labels as label}<span style:left={`${label.left}px`}>{label.text}</span>{/each}
          </div>
        </div>
      </div>
      {#if inspected}<HomeTooltip
          id={tipId}
          heading={heading(inspected.interval)}
          label={ratio ? 'Overall' : 'Total'}
          total={intervalValue(inspected.figures, metric)}
          {contributions}
          {rows}
          anchor={() => cell(inspected?.interval.start)}
          container={chartElement!}
          {scroller}
          trackWidth={width}
        />{/if}
    </div>
    {#if shown.chart.total > items.length}
      {@const { offset, total } = shown.chart}
      {@const unit = { day: 'days', week: 'weeks', month: 'months' }[grain]}
      <div class="pages">
        <span>{offset + 1}–{offset + items.length} of {total} {unit}</span>
        <button
          aria-label={`Earlier ${unit}`}
          aria-disabled={!offset}
          onclick={() => offset && turn(pageOffset(offset - 1, total))}
        >
          ‹
        </button>
        <button
          aria-label={`Later ${unit}`}
          aria-disabled={offset + items.length >= total}
          onclick={() =>
            offset + items.length < total && turn(pageOffset(offset + items.length, total))}
        >
          ›
        </button>
      </div>
    {/if}
    {#if page?.error}<div class="pages">
        {errors[page.error]}
        <button onclick={() => home.fetchPage({ kind: 'chart' }, page.offset)}>
          Retry chart page
        </button>
      </div>{/if}
  {/if}
  {#if selectedDates}<button
      class="chip"
      aria-label={`Clear interval: ${selectedDates}`}
      onclick={clear}
    >
      {selectedDates} <b aria-hidden="true">×</b>
    </button>{/if}
</section>

<style>
  .chart {
    min-width: 0;
    padding: 13px 14px 10px;
  }
  .head,
  .controls,
  .legend,
  .legend li,
  .pages {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
  }
  .head {
    justify-content: space-between;
    gap: 8px;
  }
  h2 {
    font-size: 16px;
    margin: 0;
  }
  .controls {
    margin-left: auto;
    gap: 5px;
    font-size: var(--text-sm);
  }
  .zoom {
    display: grid;
    place-items: center;
    width: var(--toggle-height);
    height: var(--toggle-height);
    padding: 0;
  }
  .zoom.unused {
    visibility: hidden;
  }
  .zoom.zoomed {
    border-color: var(--accent);
    background-color: var(--action);
  }
  .empty {
    display: grid;
    place-items: center;
    min-height: 250px;
    color: var(--secondary);
  }
  .legend {
    list-style: none;
    padding: 0;
    margin: 10px 0 0;
    gap: 5px 14px;
    color: var(--secondary);
    font-size: var(--text-sm);
  }
  .legend li {
    gap: 6px;
  }
  .swatch {
    width: 10px;
    height: 10px;
    border-radius: var(--radius-small);
  }
  .overall {
    background: var(--accent);
  }
  .timeline {
    --height: 195px;
    position: relative;
    display: grid;
    grid-template-columns: 43px minmax(0, 1fr);
    gap: 0 7px;
    margin-top: 7px;
    /* Two fingers zoom the chart, not the page. */
    touch-action: pan-x pan-y;
    font-size: var(--text-xs);
    color: var(--secondary);
  }
  .axis {
    position: relative;
    height: var(--height);
    margin-top: 12px;
  }
  .axis span {
    position: absolute;
    right: 0;
    transform: translateY(-50%);
    white-space: nowrap;
  }
  .scroller {
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: thin;
    padding-top: 12px;
  }
  .plot {
    position: relative;
    display: flex;
    height: var(--height);
  }
  .guide {
    position: absolute;
    inset-inline: 0;
    border-top: 1px solid var(--separator);
    pointer-events: none;
  }
  svg {
    overflow: visible;
  }
  .plot svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: 1;
    pointer-events: none;
  }
  path {
    fill: none;
    stroke: var(--accent);
    stroke-width: 2;
    vector-effect: non-scaling-stroke;
  }
  .cell {
    position: relative;
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    flex-direction: column-reverse;
    align-items: center;
    padding: 0;
    border: 0;
    border-radius: 3px;
    background: transparent;
    color: var(--secondary);
  }
  .cell > span {
    pointer-events: none;
  }
  .cell:enabled:hover,
  .cell.inspecting {
    background: color-mix(in srgb, var(--accent) 12%, transparent);
    box-shadow: inset 0 0 0 1px var(--control-border);
  }
  .cell[aria-pressed='true'] {
    background: color-mix(in srgb, var(--accent) 22%, transparent);
    box-shadow: 0 0 0 1.5px var(--accent);
    z-index: 1;
  }
  .cell[aria-pressed='true']::after {
    content: '';
    position: absolute;
    top: -10px;
    left: calc(50% - 3px);
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--accent);
  }
  .cell:focus-visible {
    outline-offset: 0;
    z-index: 2;
  }
  .segment {
    flex: none;
    width: 72%;
    max-width: 64px;
  }
  .dense .cell {
    border-radius: 0;
  }
  .dense .segment {
    width: calc(100% - 1px);
  }
  .dot {
    position: absolute;
    z-index: 2;
    width: min(100%, 8px);
    aspect-ratio: 1;
    min-width: 3px;
    border-radius: 50%;
    background: var(--accent);
    transform: translateY(50%);
  }
  .zero {
    width: 70%;
    height: 2px;
    flex: none;
    background: var(--accent);
  }
  .unknown {
    color: var(--warning);
    font-weight: 700;
  }
  .dense .unknown,
  .bar-mark {
    width: 2px;
    height: 6px;
    font-size: 0;
    background: var(--warning);
  }
  .dates {
    position: relative;
    height: 22px;
  }
  .dates span {
    position: absolute;
    top: 5px;
    transform: translateX(-50%);
    white-space: nowrap;
  }
  .pages {
    justify-content: flex-end;
    gap: 6px;
    margin-top: 6px;
    font-size: var(--text-sm);
    color: var(--secondary);
  }
  .pages button {
    min-width: 30px;
    padding: 3px 8px;
  }
  [aria-disabled='true'] {
    color: var(--muted);
    border-color: var(--separator);
    cursor: default;
  }
  .chip {
    display: inline-flex;
    gap: 8px;
    align-items: center;
    margin-top: 6px;
    padding: 3px 8px;
    font-size: var(--text-sm);
    border-color: var(--accent);
    background-color: var(--action);
  }
  @media (max-width: 760px) {
    .chart {
      padding: 11px;
    }
    h2 {
      font-size: var(--text-lg);
    }
    .controls {
      gap: 4px;
    }
    .controls :global(.toggle-group) {
      gap: 4px;
    }
    .controls :global(.toggle-group > button) {
      padding-inline: 7px;
    }
    .timeline {
      --height: 143px;
      grid-template-columns: 37px minmax(0, 1fr);
    }
  }
</style>
