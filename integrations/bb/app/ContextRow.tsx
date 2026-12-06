import {
  experimental_ThreadContextCardRow as CardRow,
  experimental_Icon as Icon,
  experimental_useAppPanel,
  experimental_useThreadContextKind,
  useSettings,
} from '@get-bb/plugin-sdk/app';
import { Button } from '../components/ui/button';
import type { ThreadSummaryData } from '../state';
import { CompactContextSummary } from './CompactContextSummary';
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
function signedTokens(value: number): string {
  return `${value > 0 ? '+' : value < 0 ? '−' : '±'}${formatTokens(Math.abs(value))}`;
}
export const GROWTH_EXPLANATION = 'Median growth per call over the last 10 calls';
function summaryDetail(data: ThreadSummaryData): string {
  const { callCount, compactionCount, recentGrowth } = data.summary;
  const parts = [`${callCount} ${callCount === 1 ? 'call' : 'calls'}`];
  if (compactionCount > 0) {
    parts.push(`${compactionCount} ${compactionCount === 1 ? 'compaction' : 'compactions'}`);
  }
  if (recentGrowth !== null) {
    parts.push(`input ${signedTokens(recentGrowth)}/call (${GROWTH_EXPLANATION})`);
  }
  return parts.join(' · ');
}
function usagePercent(data: ThreadSummaryData): string | null {
  return data.usage && data.usage.contextWindowTokens > 0
    ? `${Math.round((data.usage.usedTokens / data.usage.contextWindowTokens) * 100)}%`
    : null;
}
function usageText(data: ThreadSummaryData): string {
  const percent = usagePercent(data);
  if (!data.usage || percent === null) return 'Usage unavailable';
  return `${formatTokens(data.usage.usedTokens)} / ${formatTokens(data.usage.contextWindowTokens)} · ${percent}`;
}
/** Whole thousands above 1,000, so the tooltip's text changes less often. */
function roundedTokens(value: number): string {
  return value >= 1000 ? formatTokens(Math.round(value / 1000) * 1000) : formatTokens(value);
}
/** An estimate for the tooltip only: it assumes the recent rate continues. */
export function forecast(data: ThreadSummaryData): string {
  const growth = data.summary.recentGrowth;
  if (!data.usage || growth === null || growth <= 0) return '';
  const remaining = data.usage.contextWindowTokens - data.usage.usedTokens;
  if (remaining <= 0) return '';
  // Rounded so the tooltip's text changes rarely; a changing title hides a native tooltip.
  const exact = Math.ceil(remaining / growth);
  const calls = exact > 20 ? Math.round(exact / 10) * 10 : exact;
  return `Full in about ${calls.toLocaleString('en-AU')} ${calls === 1 ? 'call' : 'calls'} at the recent rate.`;
}

function ContextContent({ threadId, compact }: { threadId: string; compact: boolean }) {
  const panel = experimental_useAppPanel();
  const { snapshot } = useThreadAnalysis(threadId, true, 'summary');
  const state = snapshot.summaryState;
  const data = state ? null : snapshot.summary;
  const composition = data?.summary.latestComposition;
  const segments = useContextComposition(composition);
  if (state?.state === 'unsupportedAgent' || state?.state === 'noSession') return null;
  const detail = state ? stateMessage(state).title : 'Loading…';
  const percent = data ? usagePercent(data) : null;
  const usageHeading =
    data?.usage && percent !== null
      ? `${roundedTokens(data.usage.usedTokens)} of ${roundedTokens(data.usage.contextWindowTokens)} tokens (${percent})`
      : 'No current usage from bb';
  const usageForecast = data && percent !== null ? forecast(data) : '';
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
        usageForecast={usageForecast}
        onOpen={open}
      />
    );
  const title = state
    ? stateMessage(state).detail
    : data
      ? [`${usageHeading}.`, summaryDetail(data), usageForecast].filter(Boolean).join('\n')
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
  const kind = experimental_useThreadContextKind();
  const showSummary = useShowContextSummary();
  const enabled = kind === 'banner' && showSummary;
  const { snapshot } = useThreadAnalysis(threadId, enabled, 'summary');
  const state = snapshot.summaryState?.state;
  return enabled && state !== 'unsupportedAgent' && state !== 'noSession';
}
export function ContextSegment({ threadId }: { threadId: string }) {
  const kind = experimental_useThreadContextKind();
  const showSummary = useShowContextSummary();
  return kind === 'banner' && showSummary ? <ContextContent threadId={threadId} compact /> : null;
}
