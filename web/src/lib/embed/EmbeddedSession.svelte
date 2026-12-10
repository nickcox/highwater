<script lang="ts">
  import { setContext, onMount, tick, untrack } from 'svelte';
  import { writable } from 'svelte/store';
  import {
    collectThreadIds,
    threadMentionTexts,
    threadMentionContext,
    type ThreadLabelResolver,
  } from '../thread-mentions';
  import SessionView from '../components/SessionView.svelte';
  import { createAnalysisController, type AnalysisLoader } from './analysis-controller';
  import type { ItemContentLoader } from '../api/client';
  import {
    defaultPresentationPreferences,
    readPresentationPreferences,
    writePresentationPreferences,
    type PresentationPreferences,
  } from '../state/presentation-preferences';
  import type { SectionId } from '../state/session-sections';

  let {
    loadAnalysis,
    loadItemContent,
    resolveThreadLabels,
    openThread,
    preferencesKey,
    sections,
    defaultVerticalScale = 'session',
    density = 'standard',
  }: {
    loadAnalysis: AnalysisLoader;
    resolveThreadLabels?: ThreadLabelResolver;
    openThread?: (id: string) => void;
    loadItemContent?: ItemContentLoader;
    preferencesKey: string;
    sections?: readonly SectionId[];
    defaultVerticalScale?: 'session' | 'visible';
    density?: 'standard' | 'compact';
  } = $props();
  // The loader and storage namespace belong to this mount and do not change during its lifetime.
  const controller = createAnalysisController((signal, etag) =>
    untrack(() => loadAnalysis(signal, etag)),
  );
  const labels = writable<Record<string, string>>({});
  setContext(threadMentionContext, { labels, openThread: (id: string) => openThread?.(id) });
  const requested = new Set<string>();
  let retryAfter = 0;
  $effect(() => {
    const indexed = $controller.indexed;
    if (!indexed || !resolveThreadLabels) return;
    const ids = collectThreadIds(threadMentionTexts(indexed.analysis)).filter(
      (id) => !requested.has(id),
    );
    if (!ids.length || Date.now() < retryAfter) return;
    const request = new AbortController();
    void resolveThreadLabels(ids, request.signal)
      .then((result) => {
        if (request.signal.aborted) return;
        ids.forEach((id) => requested.add(id));
        labels.update((previous) => ({ ...previous, ...result }));
      })
      .catch(() => {
        if (!request.signal.aborted) retryAfter = Date.now() + 60_000;
      });
    return () => request.abort();
  });
  let presentation = $state.raw<PresentationPreferences>(
    untrack(() => {
      const base = defaultPresentationPreferences();
      base.river.verticalScale = defaultVerticalScale;
      return readPresentationPreferences(undefined, preferencesKey, base);
    }),
  );
  let following = $state(true);
  let statusLabel = $derived($controller.loading ? 'Updating…' : 'Live');
  let previousRevision = 0;
  let followRequest = 0;
  let view = $state<{ followLatest(): void }>();
  let disposed = false;

  function savePreferences(next: PresentationPreferences): void {
    writePresentationPreferences(next, undefined, preferencesKey);
  }
  function pin(): void {
    following = false;
    followRequest += 1;
  }
  function followLatest(): void {
    following = true;
    view?.followLatest();
  }
  $effect(() => {
    const revision = $controller.revision;
    if (revision === previousRevision) return;
    previousRevision = revision;
    if ($controller.kind === 'selection') following = true;
    if (following) {
      const request = ++followRequest;
      // Reconcile the accepted analysis before issuing a navigation command for its latest call.
      void tick().then(() => {
        if (!disposed && following && request === followRequest) view?.followLatest();
      });
    }
  });
  onMount(() => {
    void controller.refresh();
    return () => {
      disposed = true;
      controller.dispose();
    };
  });
  export function refresh(): void {
    void controller.refresh();
  }
</script>

<div class="embedded-session">
  <header>
    <button
      type="button"
      class="follow"
      aria-pressed={following}
      title={following
        ? 'Following new calls. Select to stop following.'
        : 'Select to follow new calls.'}
      onclick={() => (following ? pin() : followLatest())}
    >
      Follow latest
    </button>
    <span role="status">
      {#if $controller.error}
        Update failed
      {:else if $controller.loading || (following && $controller.indexed)}
        <span
          class="status-dot"
          class:updating={$controller.loading}
          title={statusLabel}
          aria-hidden="true"
        ></span>
        <span class="sr-only">{statusLabel}</span>
      {/if}
    </span>
    {#if $controller.error}<button type="button" onclick={() => controller.refresh()}>
        Retry
      </button>{/if}
    <!-- Native shadow slot for the host's optional header content. -->
    <svelte:element this={'slot'} name="header-end" />
  </header>
  {#if $controller.error}
    <p role="alert">
      {$controller.error}{#if $controller.indexed}
        Showing the previous analysis.{/if}
    </p>
  {/if}
  {#if $controller.indexed}
    <SessionView
      bind:this={view}
      indexed={$controller.indexed}
      {loadItemContent}
      bind:presentation
      keyboardScope="root"
      onPreferencesChange={savePreferences}
      onPin={pin}
      {sections}
      {following}
      {density}
    />
  {:else if $controller.loading}
    <p>Analysing session…</p>
  {/if}
</div>

<style>
  .embedded-session {
    min-width: 0;
    padding: 12px;
  }
  header {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
  }
  .follow[aria-pressed='true'] {
    border-color: var(--accent);
    background-color: var(--action);
    color: var(--active-text);
  }
  [role='status'] {
    display: inline-flex;
    align-items: center;
    color: var(--secondary);
    font-size: var(--text-sm);
  }
  [role='status']:empty {
    position: absolute;
  }
  .status-dot {
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    background: var(--event-success);
  }
  .status-dot.updating {
    background: var(--event-warning);
  }
  p[role='alert'] {
    color: var(--error);
  }
</style>
