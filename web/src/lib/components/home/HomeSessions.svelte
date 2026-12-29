<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { sessionPageSize, type Home } from '../../state/home.svelte';
  import { errors, type SessionRow, type Sort, type Sessions } from '../../api/statistics';
  import { formatSessionDuration, formatSessionTime } from '../../session-label';
  import { agentName } from '../../agent-names';
  import { formatInteger, formatMetric } from '../../context-river/format';
  import { formatCostSubtotal } from '../../cost-assessment';
  import { dates as formatDates } from './dates';

  let { home, open }: { home: Home; open: (id: string) => void } = $props();
  let section: HTMLElement;
  let search: HTMLInputElement;
  export function focusSearch() {
    search.focus({ preventScroll: true });
  }
  function printableKey(event: KeyboardEvent) {
    return (
      !event.isComposing &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !event.shiftKey &&
      Array.from(event.key).length === 1
    );
  }
  function withoutHeadingMarker(text: string) {
    return text.replace(/^\s*#{1,6}[ \t]+/, '');
  }
  let table: HTMLTableElement;
  let beforeComposition: string | undefined;
  function startComposition() {
    beforeComposition = search.value;
    search.focus();
  }
  function commitOnTitle(event: CompositionEvent) {
    // The search input normally receives the commit itself after focus moves.
    // Append only if composition ended on the title without updating the input.
    const previous = beforeComposition;
    beforeComposition = undefined;
    if (event.data && previous === search.value && previous === home.current.list.text)
      home.setList({ text: previous + event.data });
  }
  function navigate(event: KeyboardEvent) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    const fromSearch = event.currentTarget === search;
    if (fromSearch && (event.key !== 'ArrowDown' || event.isComposing)) return;
    if (event.isComposing || ['Process', 'Dead', 'Unidentified'].includes(event.key)) {
      search.focus();
      event.stopPropagation();
      return;
    }
    if (event.key !== ' ' && printableKey(event)) {
      event.preventDefault();
      event.stopPropagation();
      search.focus();
      home.setList({ text: home.current.list.text + event.key });
      return;
    }
    // Enter and Space activate the native title button. Never cross a page boundary.
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    const titles = [...table.querySelectorAll<HTMLButtonElement>('button.title')];
    if (!titles.length) return;
    // Let HomePanel cancel any pending Back scroll before more rows arrive.
    event.preventDefault();
    const at = titles.findIndex((button) => button === event.currentTarget);
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? titles.length - 1
          : at + (event.key === 'ArrowDown' ? 1 : -1);
    if (next < 0) search.focus();
    else titles[next]?.focus();
  }
  let undatedButton = $state<HTMLButtonElement>();
  let restore = '';
  let paging: string | undefined;
  export function cancelFocus() {
    restore = '';
    paging = undefined;
  }
  function promptLine(prompt: string | null, title: string) {
    const words = (text: string) => text.trim().replace(/\s+/g, ' ');
    const text = withoutHeadingMarker(prompt ?? '');
    const cleaned = words(text);
    if (cleaned && cleaned !== words(title) && cleaned !== words(withoutHeadingMarker(title)))
      return text;
  }
  $effect.pre(() => {
    if (home.sessions) untrack(keepPlace);
  });
  // Measure whole rows: excerpts can wrap, and the index notice can disappear in the same update.
  // A restored scroll position that has yet to be applied takes care of itself.
  function keepPlace() {
    if (!table || home.pendingScroll) return;
    const entries = () => [...table.querySelectorAll<HTMLElement>('tr.entry')];
    const before = entries();
    const anchor = [
      table.querySelector<HTMLElement>('tr.entry:focus-within'),
      table.querySelector<HTMLElement>('tr.entry:hover'),
      ...before,
    ].find((row) => {
      const box = row?.getBoundingClientRect();
      return box && box.bottom > 0 && box.top < window.innerHeight;
    });
    if (!anchor) return;
    const headerHeight = () =>
      table.getBoundingClientRect().top - section.getBoundingClientRect().top;
    const header = headerHeight();
    const had = new Map(
      before.map((row) => [row.dataset.session, row.getBoundingClientRect().height]),
    );
    void tick().then(() => {
      const after = entries();
      const at = after.findIndex((row) => row.dataset.session === anchor.dataset.session);
      if (at < 0) return;
      let added = headerHeight() - header;
      for (const row of after.slice(0, at)) {
        const was = had.get(row.dataset.session);
        if (was !== undefined) added += row.getBoundingClientRect().height - was;
      }
      if (added) window.scrollBy(0, added);
    });
  }
  function move(offset: number, parent?: string) {
    // These rows are about to be replaced, and a request for more of them would be refused.
    if (parent && !home.fresh(`children:${parent}`)) return;
    paging = parent ?? '';
    if (parent) void home.fetchPage({ kind: 'children', parent }, offset);
    else home.page(offset);
  }
  let matches = $state<number>();
  let change = 0;
  $effect.pre(() => {
    if (home.sessions || !home.busy || home.slow || home.viewChange !== change)
      matches = home.sessions?.matches;
    change = home.viewChange;
    // Noted before the rows are removed or replaced.
    if (document.activeElement instanceof HTMLElement) {
      restore = document.activeElement.dataset.sessionControl ?? restore;
    }
  });
  // Where focus goes when a refresh removes the control that had it.
  function nearest(lost: string) {
    const find = (control: string) =>
      table.querySelector<HTMLElement>(`[data-session-control="${CSS.escape(control)}"]`);
    const kind = lost.slice(0, lost.indexOf(':'));
    const id = lost.slice(kind.length + 1);
    if (kind === 'expand' || kind === 'branches') return find(`title:${id}`) ?? search;
    const titles = table.querySelectorAll<HTMLElement>('[data-session-control^="title:"]');
    if (kind === 'title') return titles[0] ?? search;
    if (kind !== 'prev' && kind !== 'next') return;
    // The other button of the same pager, or else where the pager was.
    return (
      find(`prev:${id}`) ??
      find(`next:${id}`) ??
      (id ? find(`expand:${id}`) : titles[titles.length - 1]) ??
      search
    );
  }
  $effect(() => {
    if (!home.sessions || !table) {
      // A failed refresh can remove the focused row before a replacement arrives.
      if (home.error && restore && document.activeElement === document.body) focusSearch();
      if (!home.busy || home.error) cancelFocus();
      return;
    }
    const pages = home.pages;
    if (paging !== undefined) {
      const page = paging ? pages[`children:${paging}`] : undefined;
      const first = (paging ? page?.data?.sessions : home.sessions)?.items[0];
      restore = first ? `title:${first.id}` : '';
    }
    if (!restore && paging === undefined) return;
    const target =
      restore &&
      table.querySelector<HTMLElement>(`[data-session-control="${CSS.escape(restore)}"]`);
    if (target) {
      const scroll = paging !== undefined;
      cancelFocus();
      target.focus({ preventScroll: true });
      if (scroll) target.scrollIntoView({ block: 'center' });
    } else if (
      !home.busy &&
      !Object.entries(pages).some(([key, p]) => key.startsWith('children:') && !p.data && !p.error)
    ) {
      const fallback = paging === undefined ? nearest(restore) : undefined;
      cancelFocus();
      fallback?.focus({ preventScroll: true });
    }
  });

  let catalogue = $derived(home.catalogue);
  const figureSorts = ['cost', 'calls', 'peak', 'model'];
  let temporarySort = $derived(catalogue && figureSorts.includes(home.current.list.sort));
  let list = $derived(
    temporarySort
      ? { ...home.current.list, sort: 'changed' as const, ascending: false }
      : home.current.list,
  );
  let index = $derived(home.status?.index);
  let restricted = $derived(home.current.view.filters.model || home.current.view.filters.provider);
  let undated = $derived(!!home.current.view.selection.undated);
  let hasUndated = $state(false);
  $effect.pre(() => {
    if (!home.busy)
      hasUndated = !!(home.report?.undated.details.calls || home.report?.undated.prompts);
    // Move focus before the button is removed.
    if (!undated && !hasUndated && undatedButton && document.activeElement === undatedButton)
      search.focus({ preventScroll: true });
  });
  let dates = $derived(home.report?.selected);
  const allColumns = [
    ['title', 'Session'],
    ['changed', 'Last changed'],
    ['duration', 'Duration'],
    ['calls', 'Calls'],
    ['peak', 'Peak input'],
    ['cost', 'Cost (USD)'],
  ] as const;
  let columns = $derived(catalogue ? allColumns.slice(0, 3) : allColumns);
  const allSorts = [
    ...allColumns,
    ['project', 'Project'],
    ['agent', 'Agent'],
    ['model', 'Model'],
    ['started', 'Started'],
    ['size', 'File size'],
  ] as const;
  let sorts = $derived(allSorts.filter(([key]) => !catalogue || !figureSorts.includes(key)));
  function sort(key: Sort) {
    home.setList({
      sort: key,
      ascending:
        list.sort === key ? !list.ascending : ['title', 'project', 'agent', 'model'].includes(key),
    });
  }
  function changed(value: string) {
    home.setList({
      changedToday: value === 'today',
      since: Number(value)
        ? new Date(Date.now() - Number(value) * 86400000).toISOString()
        : undefined,
    });
  }
  let period = $derived(
    list.changedToday
      ? 'today'
      : list.since
        ? Date.now() - Date.parse(list.since) < 14 * 86400000
          ? '7'
          : Date.now() - Date.parse(list.since) < 60 * 86400000
            ? '30'
            : '90'
        : '',
  );
  let filterCount = $derived(
    [...Object.values(home.current.view.filters), period, list.unknownCost || list.over].filter(
      Boolean,
    ).length,
  );
</script>

{#snippet pager(page: Sessions, offset: number, parent?: string)}
  {#if offset || offset + page.items.length < page.total}
    <tr>
      <td colspan={columns.length} class="pager">
        {#if offset}<button
            data-session-control={`prev:${parent ?? ''}`}
            onclick={() => move(Math.max(0, offset - sessionPageSize), parent)}
          >
            Previous {parent ? 'children' : 'sessions'}
          </button>{/if}
        {offset + 1}–{offset + page.items.length} of {formatInteger(page.total)}
        {#if offset + page.items.length < page.total}<button
            data-session-control={`next:${parent ?? ''}`}
            onclick={() => move(offset + page.items.length, parent)}
          >
            Next {parent ? 'children' : 'sessions'}
          </button>{/if}
      </td>
    </tr>{/if}
{/snippet}
{#snippet rows(items: SessionRow[], depth: number)}
  {#each items as row (row.id)}
    {@const expanded = !!row.children && home.current.expanded.includes(row.id)}
    {@const combined = !catalogue && !!row.children && !expanded}
    {@const d = combined ? row.combined : row.direct}
    {@const model = combined ? row.model : row.directModel}
    {@const count = combined ? row.modelCount : row.directModelCount}
    {@const time = formatSessionTime(row.metadata.changed) ?? 'Unknown'}
    {const { durationMs, gitBranch, gitBranches, moreBranches } = $derived(row.metadata)}
    {const duration = $derived(
      durationMs === null
        ? !catalogue && row.read === 'pending'
          ? 'Pending'
          : 'Unknown'
        : formatSessionDuration(durationMs),
    )}
    {@const calls = d ? formatInteger(d.calls) : '–'}
    {@const peak = d ? formatMetric(d.peakInput) : '–'}
    {const name = $derived(row.metadata.title.trim() ? row.metadata.title : 'Untitled session')}
    {const prompt = $derived(promptLine(row.metadata.firstPrompt, name))}
    {const promoted = $derived(row.metadata.fallbackId != null && !!prompt)}
    {const title = $derived(promoted ? prompt : name)}
    {const excerpt = $derived(row.matched && list.text.trim() && row.promptSnippet)}
    {const metadataId = $derived(promoted ? `home-meta-${row.id}` : undefined)}
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_click_events_have_key_events -->
    <tr
      class="entry"
      data-session={row.id}
      title={prompt ? row.metadata.firstPrompt : undefined}
      onclick={(e) => {
        if (!(e.target instanceof Element && e.target.closest('button, details'))) open(row.id);
      }}
    >
      <td style:padding-left={`${14 + Math.min(depth, 5) * 14}px`}>
        <div class={promoted && row.children ? 'expandable-prompt' : undefined}>
          {#if row.children}<button
              class="expand"
              data-session-control={`expand:${row.id}`}
              aria-label={`Show ${row.children} ${row.children === 1 ? 'child' : 'children'} of ${title}`}
              aria-describedby={metadataId}
              aria-expanded={expanded}
              onclick={() => home.expand(row.id)}
            >
              {expanded ? '▾' : '▸'}
            </button>{/if}
          <button
            class="title"
            oncompositionstart={startComposition}
            oncompositionend={commitOnTitle}
            onkeydown={navigate}
            data-session-control={`title:${row.id}`}
            aria-describedby={[metadataId, excerpt && `home-prompt-${row.id}`]
              .filter(Boolean)
              .join(' ') || undefined}
            onclick={() => open(row.id)}
          >
            {#if promoted}<span class="prompt-title">{title}</span>{:else}{title}{/if}
          </button>
        </div>
        {#if prompt && !promoted}<small class="first-prompt">{prompt}</small>{/if}
        {#if excerpt}
          <small class="prompt-snippet" id={`home-prompt-${row.id}`}>
            {#each withoutHeadingMarker(excerpt).split(/\uE000([^\uE000\uE001]*)\uE001/) as part, j}{#if j % 2}<mark>
                  {part}
                </mark>{:else}{part}{/if}{/each}
          </small>
        {/if}
        <small id={metadataId}>
          {[
            row.metadata.project ?? 'No project',
            gitBranch,
            agentName(row.metadata.agent),
            promoted && row.metadata.fallbackId,
            model && (count > 1 ? `${model} +${count - 1}` : model),
          ]
            .filter(Boolean)
            .join(' · ')}
        </small>
        {#if gitBranches?.length > 1}
          <details>
            <summary
              data-session-control={`branches:${row.id}`}
              aria-label={`Branch history for ${title}`}
              aria-describedby={metadataId}
            >
              Branch history
            </summary>
            <ol>
              {#each gitBranches as name}<li>{name}</li>{/each}
            </ol>
            {#if moreBranches}<span>+{moreBranches} more</span>{/if}
          </details>
        {/if}
        <small class="note">
          {[
            !list.tree && row.parent && `Parent: ${row.parent}`,
            !row.parent && row.metadata.isChild && 'Parent unavailable',
            !row.matched && 'Navigation only',
            combined
              ? `Combined · ${row.children} ${row.children === 1 ? 'child' : 'children'}`
              : expanded && d
                ? 'Own figures'
                : '',
            row.matched && row.promptMatch && !row.promptSnippet && 'Typed prompt match',
            !catalogue &&
              row.matched &&
              !d &&
              (row.read === 'pending'
                ? 'Figures pending'
                : row.read === 'ready' || row.read === 'callsOnly'
                  ? 'No matching calls'
                  : 'Call figures unavailable'),
          ]
            .filter(Boolean)
            .join(' · ')}
        </small>
        <small class="mobile">
          Changed {time} · Duration {duration}{#if !catalogue}
            · {calls}
            {d?.calls === 1 ? 'call' : 'calls'} · {peak} peak{/if}
        </small>
      </td><td>{time}</td><td class="duration">{duration}</td>{#if !catalogue}<td>{calls}</td><td>
          {peak}
        </td><td>
          <strong>
            <span class="sr-only">Cost (USD): </span>
            {d
              ? d.bounds
                ? formatCostSubtotal({ low: d.bounds[0], high: d.bounds[1], calls: d.calls })
                : 'Unknown'
              : '–'}
          </strong>
        </td>{/if}
    </tr>
    {#if expanded}
      {@const page = home.pages[`children:${row.id}`]}
      {#if page?.data?.sessions}{@render rows(page.data.sessions.items, depth + 1)}{@render pager(
          page.data.sessions,
          page.offset,
          row.id,
        )}
      {:else}<tr>
          <td colspan={columns.length}>{page?.error ? errors[page.error] : 'Loading children…'}</td>
        </tr>{/if}
    {/if}
  {/each}
{/snippet}
{#if !catalogue && (undated || hasUndated)}<div>
    <button
      bind:this={undatedButton}
      aria-pressed={undated}
      onclick={() => home.toggle({ undated: true })}
    >
      {undated ? 'Clear undated activity' : 'Show undated activity'}
    </button>
  </div>{/if}
<svelte:window onfocusin={cancelFocus} />
<section
  bind:this={section}
  aria-label="Sessions"
  aria-busy={home.busy && (!home.sessions || (!!home.stale && home.stale !== 'view'))}
>
  <div class="tools">
    <div class="line">
      <h2>Sessions</h2>
      <span aria-live="polite">
        {matches !== undefined
          ? `${formatInteger(matches)} matching ${matches === 1 ? 'session' : 'sessions'}`
          : home.slow
            ? 'Loading sessions…'
            : ''}
      </span>
      <input
        bind:this={search}
        oncompositionend={() => (beforeComposition = undefined)}
        onkeydown={navigate}
        type="search"
        aria-label="Search sessions"
        placeholder="Search sessions and prompts"
        autocomplete="off"
        value={list.text}
        oninput={(e) => home.setList({ text: e.currentTarget.value })}
      />
      {#if list.text}<button
          onclick={() => {
            search.focus();
            home.setList({ text: '' });
          }}
        >
          Clear search
        </button>{/if}
    </div>
    <div class="line">
      {#if catalogue}<strong>Catalogue · All dates</strong>{:else}<span>List only</span>
        <select
          aria-label="Sessions to show"
          value={list.catalogue ? 'all' : 'active'}
          onchange={(e) => home.setList({ catalogue: e.currentTarget.value === 'all' })}
        >
          <option value="active">Active in selection</option><option
            disabled={!!restricted}
            value="all"
          >
            Catalogue · all dates
          </option>
        </select>{/if}
      <label>
        Changed <select
          aria-label="Last changed"
          value={period}
          onchange={(e) => changed(e.currentTarget.value)}
        >
          <option value="">Any time</option><option
            disabled={catalogue?.zone === null}
            value="today"
          >
            Today
          </option><option value="7"> Last 7 days </option><option value="30">
            Last 30 days
          </option><option value="90">Last 90 days</option>
        </select>
      </label>
      {#if !catalogue}<label>
          Cost <select
            aria-label="Session cost"
            value={list.unknownCost ? '?' : String(list.over ?? '')}
            onchange={(e) => {
              const v = e.currentTarget.value;
              home.setList({
                unknownCost: v === '?',
                over: v && v !== '?' ? Number(v) : undefined,
              });
            }}
          >
            <option value="">Any cost</option>{#each [1, 5, 20] as n}<option value={String(n)}>
                Over ${n}
              </option>{/each}<option value="?">Unknown</option>
          </select>
        </label>{/if}
      {#if filterCount || list.text}
        {#if filterCount}<span>
            {filterCount} active {filterCount === 1 ? 'filter' : 'filters'}
          </span>{/if}
        <button
          onclick={() => {
            search.focus();
            home.clearFilters();
          }}
        >
          Clear all filters
        </button>
      {/if}
    </div>
    {#if catalogue && home.blocked.length}
      <div role="status">
        Saved filters cannot be applied: {home.blocked.join(', ')}. No sessions are shown until
        these filters are available or cleared.
        <button onclick={() => home.clearUnsupported()}>
          Clear {home.blocked.join(' and ')}
          {home.blocked.length === 1 ? 'filter' : 'filters'}
        </button>
      </div>
    {:else if restricted}Clear model and provider filters to include the catalogue.{/if}
    {#if temporarySort}Your saved sort needs figures. Showing last changed first.{/if}
    <div class="line">
      Sort by <select
        aria-label="Sort by"
        value={list.sort}
        onchange={(e) => sort(e.currentTarget.value as Sort)}
      >
        {#each sorts as [key, label]}<option value={key}>{label}</option>{/each}
      </select>
      <button
        aria-label={`Reverse sort, currently ${list.ascending ? 'ascending' : 'descending'}`}
        onclick={() => sort(list.sort)}
      >
        {list.ascending ? '↑' : '↓'}
      </button>
      <select
        aria-label="Child sessions"
        value={list.tree ? 'grouped' : 'individual'}
        onchange={(e) => home.setList({ tree: e.currentTarget.value === 'grouped' })}
      >
        <option value="grouped">Group children with parents</option>
        <option value="individual">List sessions individually</option>
      </select>
    </div>
    {#if !catalogue}<div>
        Matching calls · {undated ? 'Undated' : dates ? formatDates(dates) : 'Selected dates'} · {list.tree
          ? 'Expand for own figures'
          : 'Own figures'} · Last changed and duration are session metadata
      </div>{/if}
    {#if index && home.sessions}
      {#if index.status === 'enabled'}
        {#if index.indexed < index.total}
          <div role="status">
            Prompt index: {formatInteger(index.indexed)} of {formatInteger(index.total)} sessions. Prompt
            matches may be incomplete.
          </div>
        {/if}
        {#if list.text.trim() && index.truncated}
          <div role="status">
            Prompt matches are limited to 200. Add more words to narrow your search.
          </div>
        {/if}
      {:else if list.text.trim()}
        <div role="status">
          {index.status === 'disabled' ? 'Prompt search is off.' : 'Prompt search is unavailable.'} Only
          titles and other catalogue fields were searched.
        </div>
      {/if}
      {#if !home.sessions.matches && home.listSettled}
        <div role="status">
          {#if list.text.trim() && index.status === 'enabled' && index.truncated}
            None of the catalogue results or the first 200 prompt matches fit these filters.
          {:else if list.text.trim()}
            {filterCount
              ? 'No sessions match this search and these filters.'
              : 'No sessions match this search.'}
          {:else if filterCount}
            No sessions match these filters.
          {:else}
            {catalogue || list.catalogue
              ? 'No sessions found.'
              : 'No sessions are active in this selection.'}
          {/if}
        </div>
      {/if}
    {/if}
  </div>
  <table bind:this={table}>
    <thead>
      <tr>
        {#each columns as [key, label]}<th
            aria-sort={list.sort === key
              ? list.ascending
                ? 'ascending'
                : 'descending'
              : undefined}
          >
            <button onclick={() => sort(key)}>
              {label}{list.sort === key ? (list.ascending ? ' ↑' : ' ↓') : ''}
            </button>
          </th>{/each}
      </tr>
    </thead><tbody>
      {#if home.sessions}{@render rows(home.sessions.items, 0)}{@render pager(
          home.sessions,
          home.sessionsOffset,
        )}{/if}
    </tbody>
  </table>
</section>

<style>
  section {
    background: var(--surface);
    border: 1px solid var(--control-border);
    border-radius: var(--control-radius);
    font-size: 14px;
    overflow-wrap: anywhere;
  }
  .tools {
    padding: 12px 14px;
    display: grid;
    gap: 8px;
    color: var(--secondary);
    font-size: 12px;
  }
  .line {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  h2 {
    font-size: 16px;
    color: var(--text);
    margin: 0;
  }
  input {
    margin-left: auto;
    width: 225px;
    max-width: 100%;
    box-sizing: border-box;
  }
  select,
  input,
  button {
    font: inherit;
  }
  select {
    padding-block: 4px;
    padding-right: 30px;
  }
  input {
    padding: 7px 9px;
    color: var(--text);
    background: var(--surface);
    border: 1px solid var(--control-border);
    border-radius: var(--control-radius);
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-variant-numeric: tabular-nums;
  }
  th,
  td {
    text-align: right;
    border-top: 1px solid var(--control-border);
    padding: 10px 14px;
  }
  th {
    white-space: nowrap;
    font-size: 12px;
    color: var(--secondary);
    padding-block: 7px;
  }
  th:first-child,
  td:first-child {
    text-align: left;
    width: 52%;
  }
  td:nth-child(2) {
    min-width: 85px;
  }
  th button,
  .title {
    color: inherit;
    background: none;
    border: none;
    padding: 0;
    text-align: inherit;
    font-weight: 650;
    min-height: 0;
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .entry {
    cursor: pointer;
  }
  .expandable-prompt {
    display: flex;
    align-items: flex-start;
  }
  .expand {
    padding: 0 6px;
    min-height: 22px;
    margin-right: 6px;
  }
  .entry:hover,
  .entry:focus-within {
    background: var(--action);
  }
  details {
    cursor: auto;
    font-size: 12px;
    color: var(--secondary);
  }
  summary {
    cursor: pointer;
    color: var(--accent);
    padding-block: 6px;
  }
  ol {
    margin: 0;
    padding-left: 2em;
  }
  small {
    display: block;
    color: var(--secondary);
    font-size: 12px;
    margin-top: 2px;
  }
  .prompt-snippet mark {
    background: var(--action);
    color: var(--text);
    font-weight: 700;
    text-decoration: underline;
  }
  .prompt-title {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
  }
  .first-prompt {
    /* One line that never widens the table. */
    contain: inline-size;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .note,
  [aria-sort],
  .expand {
    color: var(--accent);
  }
  .note:empty,
  .mobile {
    display: none;
  }
  .pager {
    word-spacing: 3px;
  }
  @media (max-width: 760px) {
    .mobile {
      display: block;
    }
    thead,
    .entry td.duration,
    .entry td:not(:first-child, :last-child) {
      display: none;
    }
    input {
      width: 100%;
    }
    td {
      padding: 9px 10px;
    }
    td:first-child {
      width: auto;
    }
    td:last-child {
      white-space: nowrap;
      width: 1%;
    }
    .line:nth-child(2) span {
      width: 100%;
    }
    small {
      font-size: 11px;
    }
    section {
      font-size: 13px;
    }
  }
</style>
