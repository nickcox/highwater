import { useEffect, useRef } from 'react';
import { lt, valid } from 'semver';
import {
  useBbNavigate,
  experimental_useCodeTheme,
  experimental_useTabVisible,
} from '@get-bb/plugin-sdk/app';
import { mountHighwater, sectionPresets, type HighwaterEmbed } from '../vendor/highwater-embed';
import { useThreadAnalysis } from './use-thread-analysis';
import { ContextState } from './ContextState';
import { fetchThreadLabels, fetchThreadItemContent } from './client';
import pinned from '../host/binary-release.json';

export function ContextTab({ threadId }: { threadId: string }) {
  const navigate = useBbNavigate();
  const visible = experimental_useTabVisible();
  const { mode } = experimental_useCodeTheme();
  const { thread, snapshot, pluginId } = useThreadAnalysis(threadId, visible);
  const target = useRef<HTMLDivElement>(null);
  const view = useRef<HighwaterEmbed | null>(null);
  const refreshedCycle = useRef(0);
  const hasAnalysis = snapshot.analysis !== null;
  const version = valid(snapshot.analysis?.version ?? null);
  const theme = useRef(mode);
  theme.current = mode;

  useEffect(() => {
    if (!hasAnalysis || !target.current) return;
    let deliveredRevision = 0;
    const handle = mountHighwater({
      target: target.current,
      preferencesKey: `${pluginId}.highwater.presentation.v1`,
      theme: theme.current,
      sections: sectionPresets.panel,
      resolveThreadLabels: (ids, signal) => fetchThreadLabels(pluginId, ids, signal),
      openThread: (id) => navigate.toThread(id, { split: true }),
      density: 'compact',
      // Following shows recent calls, so scale the River to them.
      defaultVerticalScale: 'visible',
      loadAnalysis: async (signal, etag) => {
        try {
          return await thread.read(signal, etag, deliveredRevision);
        } finally {
          deliveredRevision = thread.getSnapshot().revision;
        }
      },
      loadItemContent: (sessionId, itemId, cursor, signal) =>
        fetchThreadItemContent(pluginId, threadId, sessionId, itemId, cursor, signal),
    });
    view.current = handle;
    refreshedCycle.current = thread.getSnapshot().cycle;
    return () => {
      view.current = null;
      handle.destroy();
    };
  }, [thread, threadId, pluginId, hasAnalysis]);
  useEffect(() => {
    view.current?.setTheme(mode);
  }, [mode]);
  useEffect(() => {
    if (visible && view.current && snapshot.analysis && refreshedCycle.current !== snapshot.cycle) {
      refreshedCycle.current = snapshot.cycle;
      view.current.refresh();
    }
  }, [snapshot, visible]);

  const versionWarning = version === null || lt(version, pinned.version);
  const runningVersion =
    version === null
      ? 'The running binary version is unknown.'
      : `The running binary is ${version}.`;
  const explanation = `This plugin was built for Highwater ${pinned.version}. ${runningVersion}${versionWarning ? ' Some views may not work.' : ''}`;
  const versions = (
    <span
      slot="header-end"
      role="note"
      title={explanation}
      aria-label={explanation}
      className="ml-auto whitespace-nowrap text-xs tabular-nums text-muted-foreground"
      style={{
        cursor: 'default',
        color: versionWarning
          ? 'var(--error)'
          : version === pinned.version
            ? 'var(--event-success)'
            : undefined,
      }}
    >
      {pinned.version}
      {version !== pinned.version && ` / ${version ?? '?'}`}
    </span>
  );
  return (
    <div
      className="flex h-full min-h-0 flex-col overflow-auto text-foreground"
      data-highwater-thread={threadId}
    >
      {!hasAnalysis && (
        <>
          <span className="flex px-3 pt-3">{versions}</span>
          <ContextState
            state={snapshot.state}
            loading={snapshot.loading}
            previous={hasAnalysis}
            retry={() => thread.request({ retry: true })}
          />
        </>
      )}
      {/* Fills the rest of the panel, so Highwater's background reaches the bottom of the panel
          when the content is shorter. */}
      <div ref={target} hidden={!hasAnalysis} className="shrink-0 grow bg-transparent">
        {hasAnalysis && versions}
      </div>
    </div>
  );
}
