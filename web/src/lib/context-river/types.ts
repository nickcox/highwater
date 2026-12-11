import type { ChartUnit } from '../types';

export interface RiverLayoutOptions {
  width: number;
  height: number;
  margin: { top: number; right: number; bottom: number; left: number };
  minimumVisibleThickness: number;
  verticalDomainMax?: number;
  groupByKind?: boolean;
}

export interface CallColumn {
  callIndex: number;
  x: number;
  totalDisplayWeight: number;
}

export interface RibbonPoint {
  callIndex: number;
  x: number;
  y0: number;
  y1: number;
  /** Pixel-capped endpoints cannot be handled by a uniform horizontal transform alone. */
  xBasis?:
    | { kind: 'boundary'; beforeModelCall: number }
    | { kind: 'singleton'; callIndex: number; side: -1 | 1 };
}

export interface RibbonSegment {
  key: string;
  itemId: string;
  rangeIndex: number;
  startCall: number;
  endCall: number;
  points: RibbonPoint[];
  path: string;
  hitPath: string;
  isSubpixel: boolean;
  /** The scaled drawing uses this minimum non-zero height. Infinity means no height was positive. */
  thinnest: number;
  linear?: boolean;
  groupKind?: import('../types').ContextItemKind;
  memberItemIds?: string[];
  valueByCall?: Map<number, number>;
}

export interface CompactionBoundaryLayout {
  compactionId: string;
  beforeModelCall: number;
  /** Draw the marker on the compaction call only when it immediately precedes the boundary. */
  ownCall: number | null;
  x: number;
}

export interface VersionMarkLayout {
  key: string;
  itemId: string;
  callIndex: number;
  x: number;
  y0: number;
  y1: number;
}

export interface LineageConnectorLayout {
  key: string;
  fromItemId: string;
  toItemId: string;
  compactionId: string;
  summaryItemId: string;
  /**
   * `removed`: from a removed item to the summary, or to the compaction's input when its own
   * call contains only that. `input`: from the compaction's input to the summary. `kept`: a kept
   * item, across a compaction call that does not contain it.
   */
  kind: 'removed' | 'input' | 'kept';
  /** The flow ends halfway between this call and the one before it. */
  targetBeforeModelCall: number;
  path: string;
  sourceX: number;
  sourceY: number;
  sourceY0: number;
  sourceY1: number;
  targetX: number;
  mergePath: string;
  summaryY: number;
  summaryY0: number;
  summaryY1: number;
}

export interface ContextRiverLayout {
  chartUnit: ChartUnit;
  columns: CallColumn[];
  ribbons: RibbonSegment[];
  compactions: CompactionBoundaryLayout[];
  lineageConnectors: LineageConnectorLayout[];
  versionMarks: VersionMarkLayout[];
  innerWidth: number;
  innerHeight: number;
  maxTotalDisplayWeight: number;
}
