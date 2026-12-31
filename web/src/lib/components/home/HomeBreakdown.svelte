<script lang="ts">
  import { pricedCalls } from './figures';
  import { untrack } from 'svelte';
  import type { Home } from '../../state/home.svelte';
  import {
    errors,
    type Dimension,
    type Figures,
    type Metric,
    type Report,
  } from '../../api/statistics';
  import { activePalette } from '../../theme/controller';
  import { formatInteger } from '../../context-river/format';
  import HomeGrouping from './HomeGrouping.svelte';
  import HomeDetails from './HomeDetails.svelte';
  import { groupColour, groupName, intervalValue, pageLimit, type Series } from './chart';
  import { dates } from './dates';

  let { home }: { home: Home } = $props();
  const pageRows = 5;
  // Server pages start at a multiple of the visible page size, so a visible page never spans two.
  const step = pageLimit - (pageLimit % pageRows);

  interface Shown {
    revision: string;
    rows: Report['groups']['items'];
    total: number;
    start: number;
    largest: number;
    metric: Metric;
    group: Dimension;
    figures: Figures;
    dates: string;
    selected: boolean;
  }
  let view = $derived(home.current.view);
  let key = $derived(JSON.stringify(view));
  let shown = $state.raw<Shown>();
  let series = $state.raw<Series[]>([]);
  let start = $state(0);
  let basis = untrack(() => key);
  $effect.pre(() => {
    if (home.chart) series = home.chart.series;
  });
  $effect.pre(() => {
    const report = home.report;
    const fresh = home.fresh('groups');
    const canLoad = !home.offline && home.error !== 'staleRevision';
    const page = home.pages.groups;
    const first = start;
    const current = key;
    untrack(() => {
      if (current !== basis) {
        basis = current;
        if (first) {
          start = 0;
          return;
        }
      }
      if (!report) {
        shown = undefined;
        return;
      }
      if (!fresh) return;
      if (shown?.revision !== report.revision) shown = undefined;
      const { total } = report.groups;
      if (first && first >= total) {
        start = Math.max(0, Math.floor((total - 1) / pageRows) * pageRows);
        return;
      }
      const end = Math.min(first + pageRows, total);
      const covering = [
        { offset: 0, items: report.groups.items },
        { offset: page?.offset ?? 0, items: page?.data?.groups?.items ?? [] },
      ].find((w) => w.offset <= first && w.offset + w.items.length >= end);
      if (!covering) {
        const offset = Math.floor(first / step) * step;
        if (canLoad && page?.offset !== offset) void home.fetchPage({ kind: 'groups' }, offset);
        return;
      }
      shown = {
        revision: report.revision,
        rows: covering.items.slice(first - covering.offset, end - covering.offset),
        total,
        start: first,
        largest: report.groups.items[0]?.figures[view.metric] ?? 0,
        metric: view.metric,
        group: view.group,
        figures: report.figures,
        dates: report.selected
          ? dates(report.selected)
          : view.selection.undated
            ? 'Undated'
            : 'No dated activity',
        selected: !!(view.selection.interval || view.selection.undated),
      };
    });
  });

  let metric = $derived(shown?.metric ?? view.metric);
  let group = $derived(shown?.group ?? view.group);
  let label = $derived(group[0].toUpperCase() + group.slice(1));
  const columns = {
    cost: ['Priced calls', 'Cost', 'priced calls'],
    tokens: ['Paired', 'Tokens', 'calls with both token totals'],
    perPrompt: ['Prompts', 'Per prompt', 'prompts'],
    cacheShare: ['Calls', 'Share', 'calls in the share'],
  };
  let contributions = $derived(
    metric === 'perPrompt' && (group === 'model' || group === 'provider'),
  );
  function sample(f: Figures) {
    const d = f.details;
    if (metric === 'tokens') return d.tokens.qualifying;
    if (metric === 'perPrompt') return f.prompts;
    if (metric === 'cacheShare') return d.cache.qualifying;
    return pricedCalls(d);
  }

  let panel: HTMLElement;
  let heading: HTMLHeadingElement;
  // Keep focus on the same row when rows are reordered or removed.
  let held: string | undefined;
  $effect.pre(() => {
    void shown;
    const active = document.activeElement;
    if (active instanceof HTMLElement && panel?.contains(active)) held = active.dataset.ref;
  });
  $effect(() => {
    void shown;
    if (held && document.activeElement === document.body)
      (panel.querySelector<HTMLElement>(`[data-ref="${CSS.escape(held)}"]`) ?? heading).focus({
        preventScroll: true,
      });
    held = undefined;
  });
  function turn(next: number) {
    if (shown && next >= 0 && next < shown.total) start = next;
  }
  let page = $derived(home.pages.groups);
</script>

<section
  class="breakdown"
  class:contributions
  aria-label="Breakdown"
  aria-busy={home.busy}
  bind:this={panel}
>
  <div class="head">
    <h2 tabindex="-1" bind:this={heading}>
      Breakdown {#if shown}<small>{formatInteger(shown.total)}</small>{/if}
    </h2>
    <HomeGrouping {home} />
  </div>
  <div class="row columns" aria-hidden="true">
    <span>{label}</span><span>Sessions</span><span>{columns[metric][0]}</span>
    <span>{contributions ? 'Contributions' : columns[metric][1]}</span><span></span>
  </div>
  {#if !shown}
    <div class="empty">{home.error ? 'Unavailable' : 'Loading…'}</div>
  {:else}
    <ul>
      {#each shown.rows as { group: choice, figures } (choice.ref)}
        {@const name = groupName(group, choice)}
        {@const active = view.filters[group] === choice.ref}
        {@const colour = groupColour($activePalette, series, choice.ref)}
        <li>
          <button
            class="row"
            data-ref={choice.ref}
            aria-pressed={active}
            title={`${active ? 'Clear' : 'Filter'} ${group}: ${name}`}
            onclick={() => home.filter(group, active ? undefined : choice)}
          >
            <span class="name">
              <span class="key"><i style:background={colour}></i>{name}</span>
              <span class="bar" aria-hidden="true">
                <span
                  style:background={colour}
                  style:width={`${shown.largest ? ((figures[metric] ?? 0) / shown.largest) * 100 : 0}%`}
                ></span>
              </span>
            </span>
            <span>{formatInteger(figures.active)}<span class="sr-only">{' sessions, '}</span></span>
            <span>
              {formatInteger(sample(figures))}<span class="sr-only">
                {` ${columns[metric][2]}, `}
              </span>
            </span>
            <b>{intervalValue(figures, metric)}</b>
            <span class="chevron" aria-hidden="true">{active ? '×' : '›'}</span>
          </button>
        </li>
      {/each}
    </ul>
    {#if !shown.total}<div class="empty">No activity in this selection.</div>{/if}
    <div class="pages">
      <span>
        {#if shown.total}{shown.start + 1}–{shown.start + shown.rows.length} of {formatInteger(
            shown.total,
          )} · Select a row to filter{/if}
      </span>
      {#if shown.total > pageRows}<span class="buttons">
          <button
            aria-label="Previous groups"
            aria-disabled={!shown.start}
            onclick={() => turn(start - pageRows)}
          >
            ‹
          </button>
          <button
            aria-label="Next groups"
            aria-disabled={shown.start + shown.rows.length >= shown.total}
            onclick={() => turn(start + pageRows)}
          >
            ›
          </button>
        </span>{/if}
    </div>
    {#if page?.error}<div class="pages">
        {errors[page.error]}
        <button
          onclick={() => void home.fetchPage({ kind: 'groups' }, Math.floor(start / step) * step)}
        >
          Retry groups
        </button>
      </div>{/if}
    <HomeDetails
      rows={shown.rows}
      {group}
      figures={shown.figures}
      dates={shown.dates}
      selected={shown.selected}
    />
  {/if}
</section>

<style>
  .breakdown {
    min-width: 0;
    padding-block: 13px 10px;
    border-top: 1px solid var(--separator);
    align-content: start;
  }
  @container highwater (min-width: 975px) {
    .breakdown {
      border-top: 0;
      border-left: 1px solid var(--separator);
    }
  }
  .head,
  .pages {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
    padding-inline: 14px;
  }
  h2 {
    font-size: 16px;
    margin: 0;
  }
  h2 small {
    color: var(--secondary);
    font-weight: 400;
    font-size: var(--text-sm);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 54px 62px 82px 8px;
    gap: 6px;
    align-items: center;
    text-align: right;
    padding-inline: 14px;
    font-variant-numeric: tabular-nums;
  }
  .contributions .row {
    grid-template-columns: minmax(0, 1fr) 54px 54px 86px 8px;
  }
  .columns {
    margin-top: 6px;
    min-height: 23px;
    font-size: var(--text-xs);
    color: var(--secondary);
    white-space: nowrap;
  }
  .columns span:nth-child(3) {
    white-space: normal;
  }
  .columns span:first-child,
  .name {
    text-align: left;
  }
  button.row {
    width: 100%;
    min-height: 47px;
    padding-block: 5px;
    border: 0;
    border-top: 1px solid var(--separator);
    border-radius: 0;
    background: transparent;
    font: inherit;
    font-size: var(--text-sm);
    white-space: normal;
  }
  button.row:enabled:hover,
  button.row[aria-pressed='true'] {
    background: var(--action);
  }
  button.row:focus-visible {
    outline-offset: -2px;
  }
  b {
    overflow-wrap: anywhere;
  }
  .name,
  .key {
    min-width: 0;
  }
  .name {
    display: block;
  }
  .key {
    display: block;
    font-size: var(--text-md);
    font-weight: 650;
    overflow-wrap: anywhere;
  }
  i {
    display: inline-block;
    width: 10px;
    height: 10px;
    margin-right: 6px;
    border-radius: var(--radius-small);
  }
  .bar {
    display: block;
    height: 4px;
    max-width: 160px;
    margin-top: 5px;
    overflow: hidden;
    border-radius: 3px;
    background: var(--separator);
  }
  .bar span {
    display: block;
    height: 100%;
    border-radius: 3px;
  }
  .chevron {
    color: var(--accent);
    font-size: 17px;
  }
  .pages {
    border-top: 1px solid var(--separator);
    padding-top: 7px;
    font-size: var(--text-sm);
    color: var(--secondary);
  }
  .buttons {
    display: flex;
    gap: 5px;
  }
  .buttons button {
    min-width: 30px;
    padding: 3px 8px;
  }
  [aria-disabled='true'] {
    color: var(--muted);
    border-color: var(--separator);
    cursor: default;
  }
  .empty {
    padding: 21px 14px;
    text-align: center;
    color: var(--secondary);
  }
  @media (max-width: 760px) {
    .head,
    .pages {
      padding-inline: 10px;
    }
    .row,
    .contributions .row {
      padding-inline: 10px;
      grid-template-columns: minmax(0, 1fr) 50px 48px 68px 6px;
      gap: 4px;
    }
    .contributions .row {
      grid-template-columns: minmax(0, 1fr) 46px 44px 76px 6px;
    }
    button.row {
      min-height: 40px;
    }
  }
</style>
