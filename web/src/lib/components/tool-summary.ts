import type { ModelCall } from '../types';

export function summariseTools(tools: readonly ModelCall['toolCallsAfter'][number][]) {
  const summary = new Map<string, { name: string; count: number; failed: boolean }>();
  for (const { name, failed } of tools) {
    const current = summary.get(name) ?? { name, count: 0, failed: false };
    current.count++;
    current.failed ||= failed;
    summary.set(name, current);
  }
  return [...summary.values()];
}
