<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import {
    fetchPromptSearch,
    type FiguresProgress,
    type PromptSearchResult,
    type SessionListItem,
  } from '../api/client';
  import {
    restore,
    storageKey,
    withoutFigureControls,
    activeFilters,
    printableKey,
    browserEntries,
    callsTooltip,
    clearFilters,
    models,
    projects,
    projectOf,
    pickerFirstPrompt,
    projectBranchLine,
    branchTooltip,
    tooltip,
    formatDuration,
    isFigureSort,
    type SessionBrowserState,
  } from '../session-browser';
  import { formatSessionTime, harnessName, pickerTitle } from '../session-label';
  import { agentNames } from '../agent-names';
  import { formatInteger, formatMetric } from '../context-river/format';
  let {
    sessions,
    promptRevision = '',
    serverGeneration = '',
    figures,
    initial,
    initialSearch = '',
    onSelect,
  }: {
    sessions: SessionListItem[];
    promptRevision?: string;
    serverGeneration?: string;
    figures?: FiguresProgress;
    initial?: SessionBrowserState;
    initialSearch?: string;
    onSelect: (id: string, state: SessionBrowserState) => void;
  } = $props();
  const id = $props.id();
  function readPreferences(): string | null {
    try {
      return localStorage.getItem(storageKey);
    } catch {
      return null;
    }
  }
  let browserState = $state(
    untrack(() => initial ?? { ...restore(readPreferences()), search: initialSearch }),
  );
  let scroller: HTMLDivElement;
  export function snapshot(): SessionBrowserState {
    return { ...$state.snapshot(browserState), scrollTop: scroller.scrollTop, focusedId };
  }
  export function inUse() {
    return !!(
      browserState.search !== initialSearch ||
      filterCount ||
      saved() !== original ||
      scroller.scrollTop ||
      document.getElementById(id)?.contains(document.activeElement)
    );
  }
  export function focusSearch() {
    searchInput.focus({ preventScroll: true });
  }
  function choose(id: string) {
    onSelect(id, snapshot());
  }
  let figuresEnabled = $derived(figures?.enabled !== false);
  let viewState = $derived(figuresEnabled ? browserState : withoutFigureControls(browserState));
  let promptSearchUnavailable = $state<string>();
  let promptSearchOff = $derived(!figuresEnabled || promptSearchUnavailable === serverGeneration);
  const saved = () =>
    JSON.stringify({
      version: 1,
      sort: browserState.sort,
      includeChildren: browserState.includeChildren,
    });
  const original = saved();
  let lastSaved = original;
  $effect(() => {
    const next = saved();
    if (next === lastSaved) return;
    lastSaved = next;
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      // The catalogue still works when storage is blocked.
    }
  });
  let sessionsById = $derived(new Map(sessions.map((session) => [session.id, session])));
  let unique = $derived([...sessionsById.values()]);
  $effect(() => {
    if (
      unique.length &&
      browserState.project &&
      !projects(unique).some((p) => p.project === browserState.project)
    )
      browserState.project = null;
  });
  let searchInput: HTMLInputElement;
  let table: HTMLTableElement;
  let focusedId = $state(untrack(() => initial?.focusedId));
  let filterPanelOpen = $state(false);
  type SearchOutcome = { text: string; generation: string } & (
    | { kind: 'matches'; snippets: ReadonlyMap<string, string>; result: PromptSearchResult }
    | { kind: 'failed' }
  );
  let promptSearch = $state.raw<SearchOutcome>();
  let queryActive = $derived(!!browserState.search.trim());
  let activeSort = $derived(viewState.sort);
  let filterCount = $derived(activeFilters(viewState));
  let currentSearch = $derived(
    !promptSearchOff &&
      promptSearch?.text === browserState.search &&
      promptSearch.generation === serverGeneration
      ? promptSearch
      : undefined,
  );
  let currentMatch = $derived(currentSearch?.kind === 'matches' ? currentSearch : undefined);
  let promptResult = $derived(currentMatch?.result);
  let entries = $derived(browserEntries(unique, viewState, undefined, currentMatch?.snippets));
  let restoreScroll = untrack(() => initial?.scrollTop);
  $effect(() => {
    if (!restoreScroll || !entries.length) return;
    scroller.scrollTop = restoreScroll;
    if (scroller.scrollTop >= restoreScroll || currentSearch || promptSearchOff || !queryActive)
      restoreScroll = 0;
  });
  $effect(() => {
    const text = browserState.search;
    const generation = serverGeneration;
    // Prompt writes can change results without changing any session metadata.
    void promptRevision;
    if (promptSearchOff || !text.trim()) return;

    const controller = new AbortController();
    const { signal } = controller;
    const stale = () =>
      signal.aborted || text !== browserState.search || generation !== serverGeneration;
    const timer = setTimeout(async () => {
      try {
        const response = await fetchPromptSearch(text, signal);
        if (stale()) return;
        if (response === null) {
          promptSearch = undefined;
          promptSearchUnavailable = generation;
          return;
        }
        promptSearch = {
          kind: 'matches',
          text,
          generation,
          snippets: new Map(response.results.map(({ id, snippet }) => [id, snippet])),
          result: response,
        };
      } catch {
        if (stale()) return;
        promptSearch = { kind: 'failed', text, generation };
      }
    }, 150);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  });
  let index = $derived(
    Math.max(
      0,
      entries.findIndex(({ session }) => session.id === focusedId),
    ),
  );
  let activeId = $derived(entries[index]?.session.id);
  const rowId = (sessionId: string) => `${id}-row-${sessionId}`;
  const snippetId = (sessionId: string) => `${id}-snippet-${sessionId}`;
  const figuresNoteId = (sessionId: string) => `${id}-figures-${sessionId}`;
  const figurePlaceholder = (calls: SessionListItem['calls']) =>
    calls === undefined ? 'Pending' : 'Unavailable';
  $effect(() => {
    const target = activeId;
    // Track row movement too, so a reorder keeps the highlighted row in view.
    void index;
    if (target && document.activeElement === table) {
      document.getElementById(rowId(target))?.scrollIntoView?.({ block: 'nearest' });
    }
  });

  function sort(key: SessionBrowserState['sort']['key']) {
    browserState.sort = {
      key,
      direction:
        activeSort.key === key
          ? activeSort.direction === 'asc'
            ? 'desc'
            : 'asc'
          : ['title', 'project', 'harness', 'model'].includes(key)
            ? 'asc'
            : 'desc',
    };
  }
  function key(event: KeyboardEvent) {
    if (event.target !== table) return;
    if (event.isComposing || ['Process', 'Dead', 'Unidentified'].includes(event.key)) {
      searchInput.focus();
      event.stopPropagation();
      return;
    }
    if (printableKey(event)) {
      event.preventDefault();
      event.stopPropagation();
      browserState.search += event.key;
      searchInput.focus();
      return;
    }
    if (event.key === 'ArrowUp' && index === 0) {
      event.preventDefault();
      event.stopPropagation();
      searchInput.focus();
      return;
    }
    if (!['ArrowUp', 'ArrowDown', 'Home', 'End', 'Enter'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Enter') {
      if (entries[index]) choose(entries[index].session.id);
      return;
    }
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? entries.length - 1
          : Math.max(0, Math.min(entries.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)));
    focusedId = entries[next]?.session.id;
  }
  const columns = [
    { key: 'title', label: 'Title', hide: null },
    { key: 'project', label: 'Project', hide: 'medium' },
    { key: 'harness', label: 'Agent', hide: 'wide' },
    { key: 'model', label: 'Model', hide: 'narrow' },
    { key: 'changed', label: 'Last changed', hide: null },
    { key: 'duration', label: 'Duration', hide: 'wide' },
    { key: 'calls', label: 'Calls', hide: 'medium' },
    { key: 'peak', label: 'Peak recorded input', hide: 'wide' },
    { key: 'cost', label: 'Cost', hide: null },
  ] as const;
  const hiddenBelow = (key: (typeof columns)[number]['key']) =>
    columns.find((c) => c.key === key)!.hide;
  const numeric = ['calls', 'peak', 'cost'];
  let visibleColumns = $derived(
    columns.filter(
      (c) =>
        (c.key !== 'harness' || browserState.harness === 'all') &&
        (figuresEnabled || !isFigureSort(c.key)),
    ),
  );
  let sortColumn = $derived(visibleColumns.find((c) => c.key === activeSort.key));
  const extraSorts = { started: 'Started', size: 'File size', harness: 'Agent' } as const;
  let sortLabel = $derived(
    sortColumn?.label ?? extraSorts[activeSort.key as keyof typeof extraSorts],
  );
</script>

{#snippet figure(
  value: string | Snippet | undefined,
  calls: SessionListItem['calls'],
  partial: boolean,
)}
  {#if value === undefined}
    <small>{figurePlaceholder(calls)}</small>
  {:else}
    {#if typeof value === 'function'}{@render value()}{:else}{value}{/if}
    {#if partial}<small>Partial</small>{/if}
  {/if}
{/snippet}

<div role="region" {id} aria-label="Session browser">
  <div class="filters">
    <label class="search-field">
      <span class="visually-hidden">Search</span>
      <input
        bind:this={searchInput}
        bind:value={browserState.search}
        aria-label="Search sessions"
        placeholder={!figuresEnabled
          ? 'Search title, project, branch or ID'
          : promptSearchOff
            ? 'Search title, project, branch, model or ID'
            : 'Search title, project, branch, model, prompt or ID'}
        onkeydown={(event) => {
          if (event.key === 'ArrowDown' && !event.isComposing && entries.length) {
            event.preventDefault();
            event.stopPropagation();
            focusedId = entries[0].session.id;
            table.focus();
            document.getElementById(rowId(focusedId))?.scrollIntoView?.({ block: 'nearest' });
          }
        }}
      />
    </label>
    <button
      class="filter-toggle"
      aria-expanded={filterPanelOpen}
      aria-controls={`${id}-filters`}
      onclick={() => (filterPanelOpen = !filterPanelOpen)}
    >
      Filters ({filterCount})
    </button>
    <div class="filter-panel" class:expanded={filterPanelOpen} id={`${id}-filters`}>
      <label>
        Agent<select aria-label="Agent" bind:value={browserState.harness}>
          <option value="all">All agents</option>
          {#each Object.entries(agentNames) as [agent, [name]] (agent)}
            <option value={agent}>{name}</option>
          {/each}
        </select>
      </label>
      <label>
        Project<select aria-label="Project" bind:value={browserState.project}>
          <option value={null}>All projects</option>{#each projects(unique) as p}<option
              value={p.project}
            >
              {p.project} ({p.count})
            </option>{/each}
        </select>
      </label>
      {#if figuresEnabled}<label>
          Model<select aria-label="Model" bind:value={browserState.model}>
            <option value={null}>All models</option>{#each models(unique) as m}<option
                value={m.model}
              >
                {m.model} ({m.count})
              </option>{/each}
          </select>
        </label>{/if}
      <label>
        Changed<select aria-label="Changed" bind:value={browserState.changed}>
          <option value="any">Any time</option><option value="today">
            Today
          </option>{#each [7, 30, 90] as days}<option value={`${days}d`}>
              Last {days} days
            </option>{/each}
        </select>
      </label>
      {#if figuresEnabled}<label>
          Cost<select aria-label="Cost" bind:value={browserState.cost}>
            <option value="any">Any cost</option>{#each [1, 5, 20] as amount}<option
                value={`over${amount}`}
              >
                Over ${amount}
              </option>{/each}<option value="unknown">Cost unknown</option>
          </select>
        </label>{/if}
      <label class="include-children">
        <input type="checkbox" bind:checked={browserState.includeChildren} />Child sessions
      </label>
    </div>
    <button
      class="clear"
      disabled={!filterCount && !queryActive}
      onclick={() => {
        browserState = clearFilters(browserState);
        searchInput.focus();
      }}
    >
      {queryActive ? (filterCount ? 'Clear search and filters' : 'Clear search') : 'Clear filters'}
    </button>
  </div>
  {#if queryActive && (currentSearch?.kind === 'failed' || promptSearchOff)}
    <p role="status">
      {promptSearchOff ? 'Prompt search is off.' : 'Prompt search failed.'} Only titles and other catalogue
      fields were searched.
    </p>
  {:else if promptResult && promptResult.indexed < promptResult.total}
    <p role="status">
      Prompts indexed: {formatInteger(promptResult.indexed)} of {formatInteger(promptResult.total)}
    </p>
  {/if}
  {#if !figuresEnabled}
    <p role="status">Statistics are disabled (--no-session-figures).</p>
  {:else if figures && figures.checked < figures.total}
    <p role="status">
      Figures checked for {formatInteger(figures.checked)} of {formatInteger(figures.total)} sessions.
    </p>
  {/if}
  {#if sortColumn?.hide || !sortColumn}
    <p class={['sort-summary', sortColumn?.hide && `sort-${sortColumn.hide}`]}>
      Sorted by {sortLabel}
      {activeSort.direction === 'asc' ? '↑' : '↓'}
    </p>
  {/if}
  <div class="compact-sort">
    <label>
      Sort by
      <select
        aria-label="Sort by"
        value={activeSort.key}
        onchange={(event) => sort(event.currentTarget.value as SessionBrowserState['sort']['key'])}
      >
        {#each visibleColumns as column (column.key)}
          <option value={column.key}>{column.label}</option>
        {/each}
        {#if !sortColumn}<option value={activeSort.key}>{sortLabel}</option>{/if}
      </select>
    </label>
    <button
      aria-label={`Sort direction: ${activeSort.direction === 'asc' ? 'ascending' : 'descending'}`}
      onclick={() => sort(activeSort.key)}
    >
      {activeSort.direction === 'asc' ? '↑' : '↓'}
    </button>
  </div>
  {#if promptResult?.truncated}
    <p role="status">
      Prompt matches are limited to {formatInteger(promptResult.results.length)}. Add more words to
      narrow your search.
    </p>
  {/if}
  <div class="scroll" bind:this={scroller}>
    <table
      role="grid"
      bind:this={table}
      tabindex="0"
      onkeydown={key}
      aria-label="Sessions"
      oncompositionstart={() => searchInput.focus()}
      oncompositionend={(event) => {
        if (event.target === table) browserState.search += event.data;
      }}
      aria-activedescendant={activeId ? rowId(activeId) : undefined}
    >
      <thead>
        <tr>
          {#each visibleColumns as c (c.key)}<th
              class={[`column-${c.key}`, c.hide && `hide-${c.hide}`]}
              class:number={numeric.includes(c.key)}
              aria-sort={activeSort.key === c.key
                ? activeSort.direction === 'asc'
                  ? 'ascending'
                  : 'descending'
                : 'none'}
            >
              <button onclick={() => sort(c.key)}>
                {c.label}{activeSort.key === c.key
                  ? activeSort.direction === 'asc'
                    ? ' ↑'
                    : ' ↓'
                  : ''}
              </button>
            </th>{/each}
        </tr>
      </thead>
      <tbody>
        {#each entries as { session, depth, costState, costValue, costTitle, costPartial, note, calls, callsNote, callsMissing, promptSnippet } (session.id)}
          {@const costLabel =
            costState === 'value'
              ? costValue
              : costState === 'pending'
                ? 'Cost pending'
                : 'Cost unknown'}
          {@const figuresNote =
            figuresEnabled &&
            [calls || costState !== 'pending' ? note : '', costPartial, callsMissing]
              .filter(Boolean)
              .join(' · ')}
          <!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_click_events_have_key_events -->
          <tr
            id={rowId(session.id)}
            class:focused={session.id === activeId}
            data-session-id={session.id}
            title={tooltip(session)}
            aria-label={[
              pickerTitle(session),
              projectOf(session),
              calls?.models[0]?.model,
              formatSessionTime(session.modifiedAt),
              figuresEnabled && costLabel,
            ]
              .filter(Boolean)
              .join(', ')}
            aria-describedby={[
              promptSnippet && snippetId(session.id),
              figuresNote && figuresNoteId(session.id),
            ]
              .filter(Boolean)
              .join(' ') || undefined}
            onclick={() => choose(session.id)}
          >
            <td style:padding-left={`${8 + depth * 16}px`}>
              <strong>{pickerTitle(session)}</strong><small>
                <span class="narrow-project" title={branchTooltip(session)}>
                  {projectBranchLine(session)}{projectBranchLine(session) &&
                  pickerFirstPrompt(session)
                    ? ' · '
                    : ''}
                </span>{pickerFirstPrompt(session)}
              </small>{#if browserState.includeChildren && activeSort.key !== 'changed' && session.parentReference}
                {@const parent = sessionsById.get(session.parentReference)}
                <small>
                  child of {parent ? pickerTitle(parent) : session.parentReference}
                </small>{/if}{#if promptSnippet}<small
                  class="prompt-snippet"
                  id={snippetId(session.id)}
                >
                  {#each promptSnippet.split(/\uE000([^\uE000\uE001]*)\uE001/) as part, j}{#if j % 2}<mark>
                        {part}
                      </mark>{:else}{part}{/if}{/each}
                </small>{/if}
              <small class="compact-metadata">
                {[formatSessionTime(session.modifiedAt), figuresEnabled && costLabel]
                  .filter(Boolean)
                  .join(' · ')}
              </small>
              {#if figuresNote}<small class="figure-note" id={figuresNoteId(session.id)}>
                  {figuresNote}
                </small>{/if}
            </td>
            <td class="hide-{hiddenBelow('project')}" title={branchTooltip(session)}>
              {projectOf(session) ?? ''}{#if session.gitBranch}<small>
                  {session.gitBranch}
                </small>{/if}
            </td>{#if browserState.harness === 'all'}<td class="hide-{hiddenBelow('harness')}">
                {harnessName(session)}
              </td>{/if}{#if figuresEnabled}<td
                class="hide-{hiddenBelow('model')}"
                title={callsTooltip(calls, callsNote)}
              >
                {#snippet model()}
                  {#if calls?.models.length}<span class="models">
                      <span class="model">
                        {calls.models[0].model}
                      </span>{#if calls.models.length > 1}
                        <span class="more">+{calls.models.length - 1}</span>
                      {/if}
                    </span>{/if}
                {/snippet}
                {@render figure(calls?.models.length ? model : undefined, calls, !!callsMissing)}
              </td>{/if}<td class="compact-hidden">
              {formatSessionTime(session.modifiedAt) ?? ''}
            </td>{#if figuresEnabled}<td class="hide-{hiddenBelow('duration')}">
                {formatDuration(session)}
              </td><td
                class="number hide-{hiddenBelow('calls')}"
                title={callsNote || (calls === null ? 'No call figures available' : undefined)}
              >
                {@render figure(
                  calls ? formatInteger(calls.count) : undefined,
                  calls,
                  !!callsMissing,
                )}
              </td><td
                class="number hide-{hiddenBelow('peak')}"
                title={calls
                  ? [
                      calls.peakInput === null
                        ? 'No call recorded its whole input'
                        : `Largest recorded input of one call: ${formatInteger(calls.peakInput)} tokens`,
                      callsNote,
                    ]
                      .filter(Boolean)
                      .join('; ')
                  : undefined}
              >
                {@render figure(
                  calls?.peakInput != null ? formatMetric(calls.peakInput) : undefined,
                  calls,
                  !!callsMissing,
                )}
              </td>
              <td class="number compact-hidden" title={costTitle}>
                {#if costState !== 'value'}<small>
                    {costValue}
                  </small>{:else}{costValue}{/if}
              </td>{/if}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  {#if entries.length === 0}
    <p role="status">{queryActive ? 'No sessions found.' : 'No sessions match these filters.'}</p>
  {:else if !promptResult?.truncated}
    <p role="status">
      {formatInteger(entries.length)}
      {entries.length === 1 ? 'session matches.' : 'sessions match.'}
    </p>
  {/if}
</div>

<style>
  div[role='region'] {
    container: session-browser / inline-size;
    grid-column: 1 / -1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .filters {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    align-items: flex-end;
  }
  .filter-panel {
    display: contents;
  }
  .filter-toggle,
  .compact-sort,
  .compact-metadata {
    display: none;
  }
  .sort-wide,
  .sort-medium,
  .sort-narrow {
    display: none;
  }
  .include-children {
    flex-direction: row;
    align-items: center;
    gap: 4px;
    height: 36px;
    white-space: nowrap;
  }
  .search-field {
    flex: 1 1 360px;
    min-width: min(100%, 360px);
  }
  .search-field input {
    width: 100%;
    min-width: 0;
    font-size: 14px;
  }
  .filters input:not([type='checkbox']),
  .filters select,
  .filters > button,
  .compact-sort select,
  .compact-sort button {
    height: 36px;
    box-sizing: border-box;
  }
  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  label {
    display: flex;
    flex-direction: column;
    font-size: 12px;
  }
  input,
  select,
  button {
    font: inherit;
    color: var(--text);
    background: var(--surface);
    border: 1px solid var(--control-border);
    border-radius: var(--control-radius);
    padding: 7px;
  }
  .scroll {
    overflow: auto;
    max-height: 48vh;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
    table-layout: fixed;
  }
  th {
    position: sticky;
    top: 0;
    background: var(--surface);
    text-align: left;
  }
  th:first-child {
    width: 28%;
  }
  .column-harness {
    width: 110px;
  }
  .column-changed {
    width: 150px;
  }
  .column-duration,
  .column-calls {
    width: 88px;
  }
  .column-peak {
    width: 90px;
  }
  .column-cost {
    width: 130px;
  }
  th button {
    border: 0;
    text-align: left;
  }
  .number {
    text-align: right;
  }
  th.number button {
    text-align: right;
  }
  td {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .models {
    display: flex;
    gap: 4px;
  }
  .model {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .more {
    flex: none;
    color: var(--secondary);
  }
  td {
    padding: 8px;
    border-bottom: 1px solid var(--control-border);
  }
  tr {
    cursor: pointer;
  }
  table:focus tr.focused {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
  small {
    display: block;
    color: var(--secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .figure-note {
    white-space: normal;
  }
  .prompt-snippet mark {
    background: var(--action);
    color: var(--text);
    font-weight: 700;
    text-decoration: underline;
  }
  p {
    margin: 0;
    font-size: 12px;
    color: var(--secondary);
  }
  .narrow-project {
    display: none;
  }
  @container session-browser (width > 1150px) {
    .search-field {
      /* Let wider system fonts use more of the row before the filters wrap. */
      flex-basis: 320px;
      min-width: 320px;
    }
  }
  @container session-browser (max-width: 1150px) {
    .sort-wide {
      display: block;
    }
    .hide-wide {
      display: none;
    }
  }
  @container session-browser (max-width: 820px) {
    .sort-medium {
      display: block;
    }
    .hide-medium {
      display: none;
    }
    .narrow-project {
      display: inline;
    }
    th:first-child {
      width: 40%;
    }
  }
  @container session-browser (max-width: 650px) {
    .filter-toggle {
      display: inline-block;
    }
    .filter-panel {
      display: none;
    }
    .filter-panel.expanded {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 5px 8px;
      flex-basis: 100%;
      max-height: 28vh;
      overflow: auto;
    }
    .filter-panel select {
      width: 100%;
      height: 32px;
    }
    .clear:disabled {
      display: none;
    }
  }
  @container session-browser (max-width: 510px) {
    .search-field {
      flex-basis: 100%;
      min-width: 0;
      width: 100%;
    }
    .hide-narrow,
    .compact-hidden,
    thead,
    .sort-summary {
      display: none;
    }
    .compact-sort {
      display: flex;
      gap: 4px;
      align-items: center;
    }
    .compact-sort label {
      flex-direction: row;
      align-items: center;
      gap: 6px;
    }
    .compact-sort select {
      width: auto;
    }
    .compact-sort button {
      min-width: 36px;
    }
    .compact-metadata:not(:empty) {
      display: block;
    }
    td:first-child {
      overflow-wrap: anywhere;
    }
  }
</style>
