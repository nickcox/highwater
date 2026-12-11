import type { ViewLinkState } from './view-link';

export interface SessionViewSnapshot {
  linkedView: ViewLinkState;
  navigationRevision: number;
  riverReady: boolean;
  settled: boolean;
}
