import {
  experimental_ThreadContextCardRow as CardRow,
  experimental_Icon as Icon,
  experimental_useAppPanel,
  useSettings,
} from '@get-bb/plugin-sdk/app';
import { Button } from '../components/ui/button';
import type { ThreadSummaryData } from '../state';
import { CompactContextSummary, compositionHeading } from './CompactContextSummary';
import { ContextCompositionBar, useContextComposition } from './ContextCompositionBar';
import { useThreadAnalysis } from './use-thread-analysis';
import { stateMessage } from './ContextState';

export function formatTokens(value: number): string {
  const unit = value >= 1_000_000 ? 1_000_000 : value >= 1000 ? 1000 : 1;
  return (
    new Intl.NumberFormat('en-AU', { maximumFractionDigits: unit === 1 ? 0 : 1 }).format(
      value / unit,
    ) + (unit === 1_000_000 ? 'm' : unit === 1000 ? 'k' : '')
  );
}
function summaryDetail(data: ThreadSummaryData): string {
  const { callCount, compactionCount } = data.summary;
  const parts = [`${callCount} ${callCount === 1 ? 'call' : 'calls'}`];
  if (compactionCount > 0) {
    parts.push(`${compactionCount} ${compactionCount === 1 ? 'compaction' : 'compactions'}`);
  }
  return parts.join(' · ');
}
function usagePercent(data: ThreadSummaryData): string | null {
  return data.usage && data.usage.contextWindowTokens > 0
    ? `${Math.round((data.usage.usedTokens / data.usage.contextWindowTokens) * 100)}%`
    : null;
}
// Leaves out the percentage so the card row fits on one line; the tooltip still shows it.
function usageText(data: ThreadSummaryData): string {
  if (!data.usage || usagePercent(data) === null) return 'Usage unavailable';
  return `${formatTokens(data.usage.usedTokens)} / ${formatTokens(data.usage.contextWindowTokens)}`;
}
/** Whole thousands above 1,000, so the tooltip's text changes less often. */
function roundedTokens(value: number): string {
  return value >= 1000 ? formatTokens(Math.round(value / 1000) * 1000) : formatTokens(value);
}

function ContextContent({ threadId, compact }: { threadId: string; compact: boolean }) {
  const panel = experimental_useAppPanel();
  const { snapshot } = useThreadAnalysis(threadId, true, 'summary');
  const state = snapshot.summaryState;
  // A failed refresh keeps the last summary. States that end a session have already removed it.
  const data = snapshot.summary;
  const stale =
    state && data
      ? `May be out of date. The last update failed: ${stateMessage(state).detail}`
      : undefined;
  const composition = data?.summary.latestComposition;
  const segments = useContextComposition(composition);
  if (state?.state === 'unsupportedAgent' || state?.state === 'noSession') return null;
  const detail = state ? stateMessage(state).title : 'Loading…';
  const percent = data ? usagePercent(data) : null;
  const usageHeading =
    data?.usage && percent !== null
      ? `Current window · ${roundedTokens(data.usage.usedTokens)} of ${roundedTokens(data.usage.contextWindowTokens)} tokens (${percent})`
      : 'No current usage from bb';
  const open = () => {
    panel.openTab({ tab: { id: 'context', context: { kind: 'thread' }, availability: 'action' } });
  };
  if (compact && data)
    return (
      <CompactContextSummary
        segments={segments}
        compositionIncomplete={composition?.incomplete}
        usagePercent={percent}
        usageHeading={usageHeading}
        stale={stale}
        onOpen={open}
      />
    );
  const title = data
    ? [
        usageHeading,
        ...(segments ? [`Bar: ${compositionHeading(composition?.incomplete)}`] : []),
        summaryDetail(data),
        ...(stale ? [stale] : []),
      ].join('\n')
    : state
      ? stateMessage(state).detail
      : 'Loading Highwater context summary.';
  if (compact)
    return (
      // bb shows plain title tooltips; the Button component does not accept one directly.
      <span className="flex min-w-0" title={title}>
        <Button
          variant="ghost"
          size="sm"
          className="h-auto min-w-0 justify-start gap-2 px-1 py-0.5 text-xs"
          onClick={open}
          aria-description={title}
          aria-label={`Open Context tab. ${detail}`}
        >
          <Icon name="highwater/gauge" className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate text-muted-foreground">{detail}</span>
        </Button>
      </span>
    );
  return (
    <CardRow
      icon="highwater/gauge"
      label={
        <span className="flex min-w-0 items-center gap-2 overflow-hidden">
          <span className="truncate">
            Context
            {!data && (
              <>
                {' · '}
                <span className="text-muted-foreground">{detail}</span>
              </>
            )}
          </span>
          <ContextCompositionBar segments={segments} />
        </span>
      }
      trailing={
        data && <span className="shrink-0 whitespace-nowrap tabular-nums">{usageText(data)}</span>
      }
      title={title}
      onClick={open}
    />
  );
}
export function ContextRow({ threadId }: { threadId: string }) {
  return useShowContextSummary() ? <ContextContent threadId={threadId} compact={false} /> : null;
}
function useShowContextSummary(): boolean {
  const { values, isLoading } = useSettings();
  return !isLoading && values?.showContextSummary !== false;
}
export function useContextSegmentVisible({ threadId }: { threadId: string }): boolean {
  const enabled = useShowContextSummary();
  const { snapshot } = useThreadAnalysis(threadId, enabled, 'summary');
  const state = snapshot.summaryState?.state;
  return enabled && state !== 'unsupportedAgent' && state !== 'noSession';
}
export function ContextSegment({ threadId }: { threadId: string }) {
  return <ContextContent threadId={threadId} compact />;
}
