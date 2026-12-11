import labels from '../../../data/kind-labels.json';
import type { ContextItemKind } from './types';

// The text report reads the same table. JSON output keeps the internal names.
export function kindLabel(kind: ContextItemKind): string {
  return labels[kind][0];
}

export function kindGroupLabel(kind: ContextItemKind): string {
  return labels[kind][1];
}
