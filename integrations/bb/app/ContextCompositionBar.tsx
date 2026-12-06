import { experimental_useCodeTheme } from '@get-bb/plugin-sdk/app';
import type { ContextComposition } from '../state';
import { contextItemPresentation } from '../vendor/highwater-embed';

export function useContextComposition(composition?: ContextComposition) {
  const { mode } = experimental_useCodeTheme();
  const total = composition?.segments.reduce((sum, segment) => sum + segment.tokens, 0) ?? 0;
  return composition?.segments.map(({ kind, tokens }) => ({
    kind,
    tokens,
    share: tokens / total,
    ...contextItemPresentation(kind, mode),
  }));
}

export type ContextCompositionSegments = ReturnType<typeof useContextComposition>;

export function ContextCompositionBar({ segments }: { segments: ContextCompositionSegments }) {
  if (!segments) return null;
  return (
    <span
      className="flex h-[7px] w-[72px] shrink-0 overflow-hidden rounded"
      aria-hidden="true"
      data-context-composition=""
    >
      {segments.map(({ kind, share, colour }) => (
        <span key={kind} style={{ width: `${share * 100}%`, background: colour }} />
      ))}
    </span>
  );
}
