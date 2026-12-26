<script lang="ts">
  import { onMount, onDestroy, tick, untrack } from 'svelte';
  import HomePanel from './lib/components/home/HomePanel.svelte';
  import { homeHistory } from './lib/state/home-history';
  import { homeHash, isHome } from './lib/state/home-link';
  import type { Home, Visit } from './lib/state/home.svelte';
  import { sessionHref } from './lib/session-links';
  import ThemeSelector from './lib/components/ThemeSelector.svelte';
  import EmptyCatalogue from './lib/components/EmptyCatalogue.svelte';
  import SessionView from './lib/components/SessionView.svelte';
  import SessionBrowser from './lib/components/SessionBrowser.svelte';
  import { fetchItemContent } from './lib/api/client';
  import { themeController } from './lib/theme/controller';
  import {
    readPresentationPreferences,
    writePresentationPreferences,
    type PresentationPreferences,
  } from './lib/state/presentation-preferences';
  import { shortAgentBadge } from './lib/agent-names';
  import { sessionLabels, sessionDetailLine } from './lib/session-label';
  import {
    createSessionController,
    type SessionControllerSnapshot,
  } from './lib/state/session-controller';
  import type { SessionViewSnapshot } from './lib/state/session-view';
  import {
    parseViewLink,
    isViewLinkFragment,
    serializeViewLink,
    validateViewLink,
    viewLinkSignature,
    type ViewLinkState,
  } from './lib/state/view-link';
  onDestroy(themeController.start());
  const storedPresentation = readPresentationPreferences();
  let appRoot = $state<HTMLElement>();
  let viewComponent = $state<{ restoreView(state: ViewLinkState): boolean }>();
  let viewState = $state.raw<SessionViewSnapshot | null>(null);
  let riverSessionId = $state<string | null>(null);
  const visits = homeHistory();
  const latest = document.body.hasAttribute('data-latest');
  const opensHome = (hash: string) => isHome(hash) || (!latest && !isViewLinkFragment(hash));
  const startHome = opensHome(window.location.hash);
  let atHome = $state(startHome);
  let home = $state.raw<Home>();
  let browser = $state<SessionBrowser>();
  const homeProgress = $derived(
    home?.reading.message ??
      (home && !home.status && !home.error ? 'Loading statistics…' : undefined),
  );
  let origin = $state.raw<Visit | undefined>(visits.read());
  let copySequence = 0;
  const initialLink = parseViewLink(
    typeof window === 'undefined' ? '' : window.location.hash,
    storedPresentation.river.display,
  );
  // A linked display mode must be available before the first geometry build.
  let presentation = $state.raw<PresentationPreferences>({
    ...storedPresentation,
    river: {
      ...storedPresentation.river,
      display: initialLink.state?.display ?? storedPresentation.river.display,
    },
  });
  let pendingViewLink = $state.raw<ViewLinkState | null>(initialLink.state);
  let viewLinkNotice = $state(initialLink.notice);
  let copyLinkNotice = $state('');
  let fallbackViewUrl = $state('');
  let fallbackLinkInput = $state<HTMLInputElement>();
  let urlMounted = $state(false);
  let lastReadHash = typeof window === 'undefined' ? '' : window.location.hash;
  let lastUrlSignature = '';
  let replaceNextUrl = false;
  let scheduledRangeUrl: { timer: number; hash: string; signature: string } | null = null;
  let viewRestoreQueued = false;
  let restoringView = false;

  const sessionController = createSessionController({
    initialSessionId: initialLink.state?.session,
    catalogueOnly: startHome,
    onGenerationChanged: () => home?.invalidate(),
    onAnalysisAccepted: ({ previous, next }) => {
      if (previous?.analysis.session.id === next.analysis.session.id) replaceNextUrl = true;
    },
    onSelectionChanged: () => {
      viewState = null;
    },
  });
  let indexed = $derived($sessionController.indexed);
  let selectedSessionListing = $derived(
    $sessionController.sessions.find(
      (session) => session.id === $sessionController.selectedSessionId,
    ),
  );
  let sessionLabel = $derived(
    selectedSessionListing &&
      sessionLabels($sessionController.sessions, true).get(selectedSessionListing.id),
  );
  let badge = $derived(shortAgentBadge(selectedSessionListing?.harness));
  let selectedSessionDetail = $derived(
    selectedSessionListing ? sessionDetailLine(selectedSessionListing) : '',
  );
  let linkedView = $derived(viewState?.linkedView ?? null);
  let linkedSignature = $derived(
    linkedView ? viewLinkSignature(linkedView, viewState?.navigationRevision ?? 0) : '',
  );
  $effect.pre(() => {
    void viewState?.riverReady;
    if (urlMounted && pendingViewLink && !$sessionController.loading) untrack(queueViewRestore);
  });
  $effect.pre(() => {
    if (
      urlMounted &&
      !atHome &&
      linkedView &&
      linkedView.session === $sessionController.selectedSessionId &&
      indexed &&
      !pendingViewLink &&
      !$sessionController.loading &&
      viewState?.settled
    ) {
      const view = linkedView;
      const signature = linkedSignature;
      untrack(() => syncViewUrl(view, signature));
    }
  });
  onMount(() => {
    urlMounted = true;
    let followed = '';
    function afterNavigation() {
      if (followed && followed === window.location.hash) window.scrollTo(0, 0);
      followed = '';
    }
    function followSession(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const link =
        event.target instanceof Element &&
        event.target.closest<HTMLAnchorElement>('a[href^="#/session/"]');
      if (link && !link.target && link.hash !== window.location.hash) followed = link.hash;
    }
    window.addEventListener('click', followSession);
    window.addEventListener('hashchange', afterNavigation);
    window.addEventListener('popstate', readViewUrl);
    window.addEventListener('hashchange', readViewUrl);
    if (atHome) enterHome(lastReadHash, origin);
    sessionController.start();
    return () => {
      urlMounted = false;
      home?.dispose();
      copySequence++;
      cancelRangeUrl();
      window.removeEventListener('click', followSession);
      window.removeEventListener('hashchange', afterNavigation);
      window.removeEventListener('popstate', readViewUrl);
      window.removeEventListener('hashchange', readViewUrl);
      sessionController.dispose();
    };
  });

  function defaultView(session: string, display: ViewLinkState['display']): ViewLinkState {
    return {
      session,
      view: 'river',
      display,
      scope: 'cumulative',
      range: null,
      pin: null,
      item: null,
    };
  }

  function writeHome(hash: string, data: unknown, push: boolean) {
    if (!atHome || window.location.hash !== lastReadHash) return;
    if (push && hash === lastReadHash) push = false;
    if (push) clearCopy();
    try {
      history[push ? 'pushState' : 'replaceState'](data, '', hash);
      lastReadHash = hash;
    } catch {
      viewLinkNotice = 'The browser could not update the view URL.';
    }
  }
  function clearCopy() {
    copySequence++;
    copyLinkNotice = '';
    fallbackViewUrl = '';
  }
  function enterHome(hash: string, saved?: Visit, catalogue?: Visit['catalogue']) {
    atHome = true;
    pendingViewLink = null;
    viewState = null;
    sessionController.browse();
    let initial = isHome(hash) ? visits.parse(hash) : visits.fresh();
    if (!initial) {
      viewLinkNotice = 'This Home link has invalid settings. Showing the default Home view.';
      initial = visits.fresh();
    }
    const matching = saved && homeHash(saved.view) === homeHash(initial.view) ? saved : initial;
    home = visits.start({ ...matching, catalogue: matching.catalogue ?? catalogue }, writeHome);
  }
  function returnVisit(project: boolean): Visit {
    const previous = home?.current ?? origin ?? visits.fresh();
    if (project || !previous.view.filters.project) return previous;
    const { view } = previous;
    return {
      ...previous,
      view: { ...view, filters: { ...view.filters, project: undefined } },
      projectLabel: undefined,
      chartOffset: 0,
      chartPage: undefined,
      childOffsets: undefined,
      offset: 0,
      expanded: [],
      scroll: 0,
    };
  }
  function goHome(event: MouseEvent, project = false) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const next = returnVisit(project);
    const hash = homeHash(next.view);
    if (hash === lastReadHash) return;
    try {
      history.pushState(visits.state(next), '', hash);
    } catch {
      window.location.hash = hash;
    }
    readViewUrl();
  }
  function readViewUrl(): void {
    if (lastReadHash === window.location.hash) return;
    lastReadHash = window.location.hash;
    cancelRangeUrl();
    if (lastReadHash && !isViewLinkFragment(lastReadHash) && !isHome(lastReadHash)) {
      lastUrlSignature = linkedSignature;
      return;
    }
    clearCopy();
    viewLinkNotice = '';
    lastUrlSignature = '';
    replaceNextUrl = false;
    if (home && isHome(lastReadHash) && visits.move(home)) return;
    const saved = visits.read();
    const catalogue = browser?.inUse() ? browser.snapshot() : undefined;
    if (home) {
      origin = visits.leave(home, catalogue);
      home = undefined;
    }
    if (opensHome(lastReadHash)) {
      enterHome(lastReadHash, saved, catalogue);
      return;
    }
    const wasHome = atHome;
    atHome = false;
    if (wasHome || history.state?.entry !== undefined) origin = saved;
    const storedDisplay = readPresentationPreferences().river.display;
    const parsed = parseViewLink(lastReadHash, storedDisplay);
    viewLinkNotice = parsed.notice;
    if (wasHome || !$sessionController.selectedSessionId)
      sessionController.open(parsed.state?.session);
    pendingViewLink =
      parsed.state ??
      ($sessionController.selectedSessionId
        ? defaultView($sessionController.selectedSessionId, storedDisplay)
        : null);
    if (
      pendingViewLink &&
      $sessionController.sessions.some((session) => session.id === pendingViewLink!.session) &&
      pendingViewLink.session !== $sessionController.selectedSessionId
    )
      sessionController.select(pendingViewLink.session);
  }

  function queueViewRestore(): void {
    if (viewRestoreQueued || restoringView) return;
    viewRestoreQueued = true;
    // Apply outside the reactive derivation pass so inspector projections also
    // observe the restored selection/pin, not only raw child props.
    queueMicrotask(() => {
      viewRestoreQueued = false;
      if (urlMounted && !$sessionController.loading) restoreLinkedView($sessionController);
    });
  }

  function restoreLinkedView(snapshot: SessionControllerSnapshot): void {
    if (!pendingViewLink) return;
    let requested = pendingViewLink;
    if (!snapshot.sessions.some((session) => session.id === requested.session)) {
      viewLinkNotice =
        'The session in this view link is not available here. Return to Home to choose a session or refresh after making it available.';
      if (!snapshot.selectedSessionId) {
        pendingViewLink = null;
        return;
      }
      requested = defaultView(
        snapshot.selectedSessionId,
        readPresentationPreferences().river.display,
      );
    }
    if (snapshot.selectedSessionId !== requested.session || !snapshot.indexed) return;
    // The linked range needs the measured River width.
    if (!viewState?.riverReady) return;
    const validated = validateViewLink(requested, snapshot.indexed);
    if (validated.notice)
      viewLinkNotice = [viewLinkNotice, validated.notice].filter(Boolean).join(' ');
    const state = validated.state;
    if (!viewComponent?.restoreView(state)) return;
    const request = pendingViewLink;
    restoringView = true;
    lastUrlSignature = viewLinkSignature(state, viewState?.navigationRevision ?? 0);
    // Pause URL writes until the restored view publishes, or Back/Forward could republish the old view.
    void tick().then(() => {
      if (pendingViewLink === request) pendingViewLink = null;
      restoringView = false;
      if (pendingViewLink) queueViewRestore();
    });
  }

  function cancelRangeUrl(): void {
    if (scheduledRangeUrl) window.clearTimeout(scheduledRangeUrl.timer);
    scheduledRangeUrl = null;
  }

  function commitViewUrl(hash: string, signature: string, push: boolean): void {
    if (atHome || lastReadHash !== window.location.hash) return;
    // Do not replace a foreign anchor on refresh or delayed range writes. A new
    // interaction can still push a viewer entry after the anchor.
    if (!push && lastReadHash && !isViewLinkFragment(lastReadHash)) {
      lastUrlSignature = signature;
      replaceNextUrl = false;
      return;
    }
    try {
      window.history[push ? 'pushState' : 'replaceState'](visits.state(origin, true), '', hash);
      lastReadHash = hash;
      lastUrlSignature = signature;
      replaceNextUrl = false;
    } catch {
      viewLinkNotice =
        'The browser could not update the view URL. Copy view link is still available.';
    }
  }

  function syncViewUrl(state: ViewLinkState, signature: string): void {
    const hash = serializeViewLink(state);
    if (hash === window.location.hash && signature === lastUrlSignature) {
      cancelRangeUrl();
      replaceNextUrl = false;
      return;
    }
    const push =
      !replaceNextUrl &&
      lastUrlSignature !== '' &&
      signature !== lastUrlSignature &&
      hash !== window.location.hash;
    // Browsers rate-limit history writes, so wait for continuous range movement to settle.
    if (!replaceNextUrl && lastUrlSignature !== '' && signature === lastUrlSignature) {
      if (scheduledRangeUrl?.hash === hash) return;
      cancelRangeUrl();
      const timer = window.setTimeout(() => {
        const scheduled = scheduledRangeUrl;
        cancelRangeUrl();
        if (urlMounted && scheduled) commitViewUrl(scheduled.hash, scheduled.signature, false);
      }, 400);
      scheduledRangeUrl = { timer, hash, signature };
      return;
    }
    const previous = scheduledRangeUrl;
    cancelRangeUrl();
    if (push && previous) commitViewUrl(previous.hash, previous.signature, false);
    commitViewUrl(hash, signature, push);
  }

  async function copyViewLink(): Promise<void> {
    if (pendingViewLink || (atHome ? !home : !linkedView)) return;
    const sequence = ++copySequence;
    const url = new URL(window.location.href);
    // Copying the full address could expose credentials or access tokens.
    url.username = '';
    url.password = '';
    url.search = '';
    url.hash = home ? homeHash(home.current.view) : serializeViewLink(linkedView!);
    cancelRangeUrl();
    if (!atHome) commitViewUrl(url.hash, linkedSignature, false);
    try {
      await navigator.clipboard.writeText(url.href);
      if (sequence !== copySequence) return;
      copyLinkNotice = atHome
        ? 'View link copied.'
        : 'View link copied. Recipients need access to this session.';
      fallbackViewUrl = '';
    } catch {
      if (sequence !== copySequence) return;
      copyLinkNotice = 'Clipboard access is unavailable. Copy the view link below.';
      fallbackViewUrl = url.href;
      await tick();
      fallbackLinkInput?.focus();
      fallbackLinkInput?.select();
    }
  }

  function selectSession(sessionId: string, catalogue?: Visit['catalogue']): void {
    cancelRangeUrl();
    clearCopy();
    viewLinkNotice = '';
    pendingViewLink = null;
    if (home) {
      origin = visits.leave(home, catalogue);
      home = undefined;
    }
    // The ordinary catalogue is not restricted by the Home project filter.
    if (catalogue && origin?.view.filters.project) origin = returnVisit(false);
    atHome = false;
    lastUrlSignature = '';
    replaceNextUrl = false;
    const hash = sessionHref(sessionId);
    try {
      history.pushState(visits.state(origin), '', hash);
      lastReadHash = hash;
    } catch {
      viewLinkNotice = 'The browser could not update the view URL.';
    }
    sessionController.select(sessionId);
    window.scrollTo(0, 0);
  }
</script>

<main bind:this={appRoot}>
  <header class="titlebar">
    <div class="title-summary">
      <h1 aria-label="Highwater">
        <a href={homeHash(returnVisit(false).view)} onclick={goHome} aria-label="Highwater Home">
          <svg class="logo" viewBox="6 19 52 36" width="30" height="21" aria-hidden="true">
            <path d="M8 54 C20 52 30 40 56 30 L56 54 Z" fill="var(--item-type-toolResult)" />
            <path d="M8 54 C22 53 32 46 56 40 L56 54 Z" fill="var(--item-type-assistantMessage)" />
            <path d="M8 54 C24 54 36 50 56 48 L56 54 Z" fill="var(--item-type-userMessage)" />
            <path
              d="M8 22 H56"
              stroke="var(--accent)"
              stroke-opacity="0.75"
              stroke-width="2.25"
              stroke-dasharray="3.5 3.5"
              stroke-linecap="round"
            />
          </svg>
          Highwater
        </a>
      </h1>
      <div class="title-status">
        <nav aria-label="View">
          <a href={homeHash(returnVisit(false).view)} onclick={goHome}>Home</a>
          {#if !atHome}
            {#if origin?.view.filters.project}
              / <a href={homeHash(origin.view)} onclick={(e) => goHome(e, true)}>
                {origin.projectLabel ?? 'Project'}
              </a>
            {/if}
            / <span aria-current="page">Session</span>
          {:else if home}<button onclick={copyViewLink}>Copy view link</button>{/if}
        </nav>
        <div class="status-row">
          <p class="live-status">
            <span data-testid="live-status">
              {$sessionController.liveStatus === 'live'
                ? (homeProgress ?? 'Watching for changes')
                : $sessionController.liveStatus === 'reconnecting'
                  ? 'Reconnecting for live updates'
                  : 'Live updates unavailable'}
            </span>{#if selectedSessionDetail}<span
                class="session-detail"
                title={selectedSessionDetail}
              >
                {' · '}{selectedSessionDetail}
              </span>{/if}
          </p>
          <!-- Says what is happening once, without the changing numbers. -->
          {#if home}<span class="sr-only" role="status" aria-label="Reading progress">
              {homeProgress?.split(':')[0]}
            </span>{/if}
          {#if ($sessionController.liveStatus !== 'live' || $sessionController.sessions.length === 0) && !$sessionController.catalogueWarning && !$sessionController.analysisWarning && !$sessionController.sessionListError && !$sessionController.analysisError}
            <button type="button" class="status-refresh" onclick={() => sessionController.retry()}>
              Refresh
            </button>
          {/if}
        </div>
      </div>
    </div>
    <div class="theme-controls"><ThemeSelector /></div>
    {#if selectedSessionListing && sessionLabel}
      <h2 class="session-label" data-session-id={selectedSessionListing.id} title={sessionLabel}>
        {badge ? sessionLabel.replace(/^\[.*?\]/, `[${badge}]`) : sessionLabel}
      </h2>
    {/if}
  </header>

  {#if viewLinkNotice || copyLinkNotice}
    <p role="status" aria-label="View link status">{viewLinkNotice} {copyLinkNotice}</p>
  {/if}
  {#if fallbackViewUrl}
    <label class="view-link-fallback">
      View link <input bind:this={fallbackLinkInput} readonly value={fallbackViewUrl} />
    </label>
  {/if}

  {#if $sessionController.catalogueWarning || $sessionController.analysisWarning}
    <section class="refresh-warning" role="status" aria-label="Refresh warnings">
      {#if $sessionController.catalogueWarning}<p>{$sessionController.catalogueWarning}</p>{/if}
      {#if $sessionController.analysisWarning}<p>{$sessionController.analysisWarning}</p>{/if}
      <button type="button" onclick={() => sessionController.retry()}>Refresh</button>
    </section>
  {/if}
  {#if $sessionController.sessionListError}
    <section class="state error">
      <h2>Could not discover sessions</h2>
      <p>{$sessionController.sessionListError}</p>
      <button type="button" onclick={() => sessionController.retry()}>Retry</button>
    </section>
  {/if}
  {#if atHome}
    {#if !$sessionController.sessions.length && !$sessionController.loading && !$sessionController.sessionListError}
      <section class="state"><EmptyCatalogue /></section>
    {:else if home}{#key home}<HomePanel
          {home}
          listing={{
            generation: $sessionController.serverGeneration,
            catalogRevision: $sessionController.catalogRevision,
            sessions: $sessionController.sessions,
          }}
          open={selectSession}
          {browser}
        >
          {#snippet catalogue()}
            <SessionBrowser
              bind:this={browser}
              initialSearch={home?.current.list.text}
              sessions={$sessionController.sessions}
              figures={home?.status?.status === 'disabled'
                ? { enabled: false, checked: 0, total: 0 }
                : $sessionController.figures}
              promptRevision={$sessionController.promptRevision}
              serverGeneration={$sessionController.serverGeneration}
              initial={home?.current.catalogue}
              onSelect={selectSession}
            />
          {/snippet}
        </HomePanel>{/key}{/if}
  {:else if $sessionController.sessionListError}
    <!-- Catalogue errors are shown above on both routes. -->
  {:else if $sessionController.sessions.length === 0 && !$sessionController.loading}
    {#if $sessionController.selectedRemoved}
      <section class="state">
        <h2>Selected session is no longer available</h2>
        <p>Return to Home to check for new sessions.</p>
      </section>
    {:else}
      <section class="state">
        <EmptyCatalogue />
      </section>
    {/if}
  {:else if $sessionController.selectedRemoved}
    <section class="state">
      <h2>Selected session is no longer available</h2>
      <p>Return to Home to choose another session.</p>
    </section>
  {:else if $sessionController.loading}
    <section class="state"><p>Analysing session…</p></section>
  {:else if $sessionController.analysisError}
    <section class="state error">
      <h2>Could not render this session</h2>
      <p>{$sessionController.analysisError}</p>
      <button type="button" onclick={() => sessionController.retry()}>Retry</button>
    </section>
  {:else if indexed}
    <SessionView
      bind:this={viewComponent}
      {indexed}
      sessions={$sessionController.sessions}
      sessionReference={$sessionController.selectedSessionId}
      loadItemContent={fetchItemContent}
      bind:presentation
      bind:viewState
      bind:riverSessionId
      keyboardOwner={appRoot}
      onPreferencesChange={writePresentationPreferences}
      onCopyViewLink={copyViewLink}
      copyDisabled={pendingViewLink !== null || !viewState?.settled}
    />
  {/if}
</main>

<style>
  main {
    max-width: 1500px;
    min-width: 0;
    margin: 0 auto;
    padding: 26px;
  }
  h1 a {
    display: flex;
    align-items: center;
    gap: 8px;
    color: inherit;
    text-decoration: none;
  }
  nav {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    align-items: center;
    overflow-wrap: anywhere;
    max-width: 100%;
    font-size: var(--text-sm);
  }
  .titlebar {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      'title theme'
      'session session'
      'status status';
    align-items: center;
    gap: 10px 24px;
    min-width: 0;
  }
  .title-summary {
    display: contents;
  }
  .title-summary > h1 {
    grid-area: title;
  }
  .title-status {
    grid-area: status;
    min-width: 0;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 20px;
  }
  .session-label {
    overflow-wrap: anywhere;
    grid-area: session;
    width: 100%;
  }
  .theme-controls {
    grid-area: theme;
  }
  .titlebar > * {
    min-width: 0;
    max-width: 100%;
  }
  h1 {
    margin: 0;
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 24px;
    letter-spacing: -0.03em;
  }
  .titlebar p {
    color: var(--secondary);
    margin: 4px 0 0;
  }
  .status-row {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    flex: 1 1 240px;
    max-width: 720px;
    margin-top: 4px;
    font-size: var(--text-sm);
    min-height: calc(1.4em + 6px);
  }
  .titlebar .status-row > .live-status {
    flex: 0 1 auto;
    min-width: 0;
    margin: 0;
  }
  .status-refresh {
    flex: none;
    min-height: 0;
    padding: 2px 9px;
    font-size: var(--text-sm);
    line-height: 1.4;
  }
  .live-status {
    max-width: 640px;
    overflow: hidden;
    font-size: var(--text-sm);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  h2 {
    font-size: var(--text-lg);
    margin: 0;
  }
  .view-link-fallback {
    display: block;
  }
  .view-link-fallback input {
    display: block;
    box-sizing: border-box;
    width: min(100%, 64rem);
  }
  .state {
    margin-top: 24px;
    padding: 24px;
    border-radius: var(--radius);
    background: var(--plot);
    border: 1px solid var(--separator);
  }
  .state h2 {
    font-size: 18px;
  }
  .state.error {
    border-color: var(--error-border);
    color: var(--error);
  }
  .refresh-warning {
    margin-top: 14px;
    padding: 10px 14px;
    border: 1px solid var(--warning-border);
    border-radius: var(--radius);
    background: var(--warning-surface);
    color: var(--warning);
  }
  @container highwater (max-width: 850px) {
    main {
      padding: 16px;
    }
  }
  @container highwater (max-width: 380px) {
    .titlebar {
      grid-template-columns: minmax(0, 1fr);
      grid-template-areas:
        'title'
        'theme'
        'session'
        'status';
    }
    .theme-controls {
      justify-self: start;
    }
  }
</style>
