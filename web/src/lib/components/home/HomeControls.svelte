<script lang="ts">
  import { tick } from 'svelte';
  import { dates } from './dates';
  import { dimensions, type Dates, type Metric } from '../../api/statistics';
  import type { Home } from '../../state/home.svelte';
  import HomeFilter from './HomeFilter.svelte';
  import CoverageDetails from './CoverageDetails.svelte';
  import {
    metrics,
    value,
    prompts,
    incomplete,
    unpriced,
    tokens,
    promptContributions,
  } from './figures';
  import { formatInteger } from '../../context-river/format';
  let { home }: { home: Home } = $props();
  let view = $derived(home.current.view);
  let range = $derived(
    home.chart?.range ??
      (view.dates.period === 'fixed' ? { start: view.dates.from, end: view.dates.to } : null),
  );
  let f = $derived(home.report?.figures);
  let undated = $derived(home.report?.undated);
  let loading = $derived(home.error ? 'Unavailable' : 'Loading…');
  // A new metric or grouping leaves these values current.
  let updating = $derived(home.busy && (!f || home.stale === 'all' || home.stale === 'selection'));
  let customButton: HTMLButtonElement;
  let coverage: HTMLDetailsElement;
  let cards: HTMLDivElement;
  let form = $state<HTMLFormElement>();
  let counts: HTMLDivElement;
  $effect.pre(() => {
    const hold = home.busy && !f;
    for (const element of [cards, counts, coverage]) {
      if (element)
        element.style.minHeight =
          hold && (element !== coverage || coverage.open)
            ? `${element.getBoundingClientRect().height}px`
            : '';
    }
  });
  function close() {
    custom = false;
    customButton.focus();
  }
  let custom = $state(false);
  let fromInput = $state<HTMLInputElement>();
  let from = $state('');
  let to = $state('');
  const periods = {
    '7d': '7 days',
    '30d': '30 days',
    '90d': '90 days',
    all: 'All',
    fixed: 'Custom',
  };
  async function change(period: Dates['period']) {
    if (period !== 'fixed') {
      custom = false;
      home.setView({ dates: { period } });
    } else if (!custom) {
      from = range?.start ?? '';
      to = range?.end ?? '';
      custom = true;
      await tick();
      fromInput?.focus();
    }
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (!custom || e.key !== 'Escape') return;
    if (e.target === customButton || form?.contains(e.target as Node)) close();
  }}
/>
<div class="row">
  <div class="row dates">
    <strong>{range ? dates(range) : periods[view.dates.period]}</strong>
    {home.chart?.zone ?? home.status?.zone ?? ''}
  </div>
  <div class="toggle-group" role="group" aria-label="Date range">
    {#each Object.entries(periods) as [period, label]}<button
        aria-pressed={(custom ? 'fixed' : view.dates.period) === period}
        onclick={(event) => {
          if (period === 'fixed') customButton = event.currentTarget;
          change(period as Dates['period']);
        }}
      >
        {label}
      </button>{/each}
  </div>
</div>
{#if custom}<form
    bind:this={form}
    class="row custom"
    onsubmit={(e) => {
      e.preventDefault();
      home.setView({ dates: { period: 'fixed', from, to } });
      close();
    }}
  >
    <div class="row">
      <label>
        From <input type="date" required bind:this={fromInput} bind:value={from} />
      </label><label>To <input type="date" required min={from} bind:value={to} /></label>
    </div>
    <div class="row">
      <button>Apply dates</button><button type="button" onclick={close}>Cancel</button>
    </div>
  </form>{/if}
<div class="grid">
  {#each dimensions as dimension}<HomeFilter {home} {dimension} />{/each}
</div>

<div class="grid" bind:this={cards} aria-busy={updating}>
  {#each Object.keys(metrics) as key}{@const metric = key as Metric}
    <button aria-pressed={view.metric === metric} onclick={() => home.setView({ metric })}>
      {metrics[metric]}<strong>{f ? value(f, metric) : loading}</strong>
      <!-- Takes one line even when empty, so that cards keep their height while loading. -->
      <small>
        {#if f}{#if metric === 'cost' && unpriced(f.details)}{formatInteger(unpriced(f.details))} unpriced
            {unpriced(f.details) === 1 ? 'call' : 'calls'}{:else if metric === 'perPrompt'}{prompts(
              f,
            )}{:else if metric === 'cacheShare' && f.details.cache.sums}{tokens(
              f.details.cache.sums[1],
            )} cached tokens{/if}{/if}
      </small>
    </button>{/each}
</div>
<div bind:this={counts} aria-busy={updating}>
  {#if f}{formatInteger(f.active)} active {f.active === 1 ? 'session' : 'sessions'} · {prompts(f)} · {formatInteger(
      f.details.calls,
    )} model {f.details.calls === 1 ? 'call' : 'calls'}{:else}{loading}{/if}
</div>
<details bind:this={coverage} aria-busy={updating}>
  <summary class="disclosure">
    Coverage &amp; dates {#if f && incomplete(f)}<span role="img" aria-label="Missing measurements">
        ⚠
      </span>{/if}
  </summary>
  <p>
    Calls and prompts count on their own dates. Only matching calls determine session rows and
    active counts. Failed attempts with placeholder counters count as model calls but do not
    contribute to the four metrics. Failed calls with measured usage can still contribute.
  </p>
  <p>
    {promptContributions}
  </p>
  {#if !f}{loading}{:else}{#if home.report?.selected}{dates(
        home.report.selected,
      )}{:else if view.selection.undated}Undated{:else}No dated activity{/if}
    <CoverageDetails figures={f} />{/if}
  {#if !view.selection.undated}<details>
      <summary class="disclosure">
        Undated activity: {#if undated}{formatInteger(undated.details.calls)}
          {undated.details.calls === 1 ? 'call' : 'calls'}, {prompts(undated)}{:else}{loading}{/if}
      </summary>{#if undated}<CoverageDetails figures={undated} />{/if}
    </details>{/if}
</details>

<style>
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px;
    color: var(--muted);
  }
  .custom,
  .custom .row {
    justify-content: flex-end;
    gap: 6px;
  }
  .toggle-group {
    gap: 2px;
    padding: 2px;
    border: 1px solid var(--control-border);
    border-radius: var(--control-radius);
    background: var(--surface);
  }
  .toggle-group button {
    border-radius: var(--radius-small);
  }
  .toggle-group button[aria-pressed='false'] {
    border-color: transparent;
    color: var(--secondary);
  }
  .toggle-group button[aria-pressed='false']:hover {
    background: var(--surface-raised);
    color: var(--text);
  }
  .dates strong {
    color: var(--text);
    font-size: var(--text-lg);
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
  }
  .grid button {
    display: flex;
    flex-direction: column;
    align-items: start;
    text-align: left;
    white-space: normal;
    padding: 14px;
    gap: 6px;
    color: var(--muted);
    position: relative;
    border-radius: var(--radius);
    font-size: var(--text-md);
  }
  .grid strong {
    font-size: 26px;
    color: var(--text);
  }
  .grid small {
    font-size: inherit;
    min-height: 1lh;
  }
  .grid button::after {
    content: '';
    position: absolute;
    right: 12px;
    top: 15px;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    border: 1px solid var(--control-border);
  }
  .grid button[aria-pressed='true'] {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 12%, var(--surface));
    color: var(--accent);
  }
  .grid button[aria-pressed='true']::after {
    background: var(--accent);
  }
  span {
    color: var(--warning);
  }
  @media (max-width: 760px) {
    .grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .grid button {
      padding: 9px;
      font-size: var(--text-sm);
    }
    .grid strong {
      font-size: 21px;
    }
    .grid button::after {
      right: 7px;
      top: 11px;
    }
    .dates,
    .toggle-group {
      width: 100%;
    }
    .toggle-group button {
      flex: 1 auto;
      padding-inline: 2px;
      font-size: var(--text-xs);
    }
  }
</style>
