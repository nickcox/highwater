import { getContext } from 'svelte';
import type { SessionAnalysis } from './types';
import { readable, type Readable } from 'svelte/store';

export type ThreadLabelResolver = (
  ids: string[],
  signal: AbortSignal,
) => Promise<Record<string, string>>;
export const threadMentionContext = Symbol('thread mentions');
export interface ThreadMentions {
  labels: Readable<Record<string, string>>;
  openThread?: (id: string) => void;
}
export function useThreadMentions(): ThreadMentions {
  return getContext<ThreadMentions>(threadMentionContext) ?? { labels: readable({}) };
}
export function mentionParts(text: string, labels: Record<string, string>) {
  const parts: { text: string; id?: string }[] = [];
  let end = 0;
  for (const match of text.matchAll(/@thread:(thr_[a-zA-Z0-9_-]+)(?![a-zA-Z0-9_\-…])/g)) {
    parts.push({ text: text.slice(end, match.index) });
    const id = match[1];
    parts.push(labels[id] ? { text: `“${labels[id]}”`, id } : { text: match[0] });
    end = match.index! + match[0].length;
  }
  parts.push({ text: text.slice(end) });
  return parts;
}
export function formatThreadMentions(text: string, labels: Record<string, string>): string {
  return mentionParts(text, labels)
    .map((part) => part.text)
    .join('');
}
export function* threadMentionTexts(analysis: SessionAnalysis): Iterable<string> {
  for (const item of analysis.contextItems) {
    yield item.label;
    if (item.preview) {
      yield item.preview.text;
      if (item.preview.expandedText !== undefined) yield item.preview.expandedText;
    }
  }
  for (const turn of analysis.turns ?? []) {
    if (turn.prompt !== null) yield turn.prompt;
  }
}
export function collectThreadIds(texts: Iterable<string>): string[] {
  const ids = new Set<string>();
  for (const text of texts) {
    for (const match of text.matchAll(/@thread:(thr_[a-zA-Z0-9_-]+)(?![a-zA-Z0-9_\-…])/g))
      ids.add(match[1]);
  }
  return [...ids];
}
