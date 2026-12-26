import type {
  Choice,
  DateRange,
  Dimension,
  Figures,
  Grain,
  Metric,
  Report,
} from '../../api/statistics';
import { agentName } from '../../agent-names';
import { formatCost } from '../../context-river/format';
import type { Palette } from '../../theme/palettes';
import { tokens, value } from './figures';

export type Series = Report['chart']['series'][number];
export type Interval = Report['chart']['items'][number]['interval'];

/** Server pages hold at most this many chart intervals or breakdown groups. */
export const pageLimit = 128;

export const narrowestInterval = 3;
const widestInterval = 100;

/** The interval width in pixels when a page of intervals is fitted to the chart. */
export function fittedInterval(room: number, count: number) {
  return Math.max(narrowestInterval, count ? room / count : 0);
}

/** The interval width after zooming by a factor, or null for the fitted view. */
export function zoomInterval(width: number, factor: number, fitted: number) {
  const next = Math.min(widestInterval, width * factor);
  return next > fitted ? next : null;
}

/** The offset of the chart page holding an interval. Pages are counted back from the end of the
 * range, so the latest page is full. The oldest page is also full and can overlap the next. */
export function pageOffset(position: number, total: number) {
  const later = Math.floor((total - 1 - Math.min(position, total - 1)) / pageLimit);
  return Math.max(0, total - pageLimit * (later + 1));
}

/** The offset of the chart page holding the selected interval, or else of the latest page. */
export function defaultPage(
  total: number,
  selected: string | undefined,
  range: DateRange | null,
  grain: Grain,
) {
  if (!selected || !range) return pageOffset(total - 1, total);
  const months = (iso: string) => Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7));
  // The first and last weeks can be partial, so round up to count whole Mondays.
  const index =
    grain === 'month'
      ? months(selected) - months(range.start)
      : Math.ceil(
          (Date.parse(selected) - Date.parse(range.start)) /
            (86_400_000 * (grain === 'week' ? 7 : 1)),
        );
  return pageOffset(Math.max(0, index), total);
}

export function groupName(dimension: Dimension, choice: Choice) {
  if (dimension === 'agent' && choice.name) return agentName(choice.name);
  return choice.name ?? (dimension === 'project' ? 'No project' : `Unknown ${dimension}`);
}

export function seriesName(dimension: Dimension, series: Series) {
  return 'other' in series ? 'Other' : groupName(dimension, series);
}

/** Theme colour slots for the top five groups in rank order, then the grey used for Other. */
const slots = [1, 0, 3, 4, 2];
export function seriesColour(palette: Palette, index: number) {
  return palette.items[slots[index] ?? 7];
}

export function groupColour(palette: Palette, series: readonly Series[], ref: string) {
  const index = series.findIndex((s) => 'ref' in s && s.ref === ref);
  return seriesColour(palette, index < 0 ? slots.length : index);
}

/** The value() of figures.ts, except that no matching calls always means no activity, even when
 * some sessions could not be read. */
export function intervalValue(f: Figures, metric: Metric) {
  return f.details.calls ? value(f, metric) : 'No activity';
}

export type Mark = 'value' | 'zero' | 'unknown' | 'none';
export function mark(f: Figures, metric: Metric): Mark {
  const n = f[metric];
  if (n !== null) return n === 0 ? 'zero' : 'value';
  return intervalValue(f, metric) === 'Unknown' ? 'unknown' : 'none';
}

/** Four equal steps up to a round number at or above the largest value on the chart page. */
export function ticks(values: (number | null)[], metric: Metric) {
  if (metric === 'cacheShare') return [1, 0.75, 0.5, 0.25, 0];
  const largest = Math.max(0, ...values.map((v) => v ?? 0));
  const rough = largest ? largest / 4 : metric === 'tokens' ? 1000 : 1;
  const scale = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].find((n) => n * scale >= rough * (1 - 1e-9))! * scale;
  return [4, 3, 2, 1, 0].map((n) => n * step);
}

export function tickLabel(n: number, metric: Metric) {
  if (metric === 'tokens') return tokens(n);
  if (metric === 'cacheShare') return `${n * 100}%`;
  return formatCost(n).replace(/\.00$/, '');
}

const date = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Date(iso).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' });

export function weekday(iso: string) {
  return date(iso, { weekday: 'short' });
}

export function axisDate(iso: string, monthly: boolean, year: boolean) {
  return date(iso, {
    day: monthly ? undefined : 'numeric',
    month: 'short',
    year: year ? 'numeric' : undefined,
  });
}
