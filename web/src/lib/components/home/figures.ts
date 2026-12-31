import {
  formatCost,
  formatInteger,
  formatMetric,
  formatRatioPercent,
  formatSessionCost,
} from '../../context-river/format';
import type { Figures, Metric, Details } from '../../api/statistics';
export const promptContributions =
  'Model and provider filters do not filter prompts. Their values are contributions to Cost per prompt, not averages for prompts sent to each model or provider.';
export const metrics = {
  cost: 'Cost (USD)',
  tokens: 'Tokens',
  perPrompt: 'Cost per prompt',
  cacheShare: 'Cache-read share',
};
export function pricedCalls(d: Details) {
  return d.recorded.qualifying + d.estimated.qualifying + d.apiEquivalent.qualifying + d.free;
}
export function unpriced(d: Details) {
  return d.missingTime + d.missingUsage + d.noPrice;
}
export function incomplete(f: Figures) {
  const d = f.details;
  return Boolean(
    unpriced(d) ||
    [d.tokens, d.cache].some(
      (s) =>
        s.missingBoth ||
        s.missingInput ||
        s.missingSecond ||
        s.unavailable ||
        (s.qualifying && !s.sums),
    ) ||
    (!d.bounds && d.calls > d.failedPlaceholders),
  );
}
export function prompts(f: Figures) {
  return f.missing.prompts
    ? f.prompts
      ? `${formatInteger(f.prompts)} known prompts`
      : 'Prompt data missing'
    : `${formatInteger(f.prompts)} prompt${f.prompts === 1 ? '' : 's'}`;
}
const compact = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 2 });
export function tokens(n: number) {
  return n < 1000 ? formatMetric(n) : compact.format(n);
}
export function value(f: Figures, m: Metric, detail = false) {
  const n = f[m];
  if (n !== null) {
    if (m === 'tokens') return detail ? formatInteger(n) : tokens(n);
    if (m === 'cacheShare') return n > 0 && n < 0.001 ? '<0.1%' : formatRatioPercent(n);
    return detail || n < 0.01 ? formatCost(n) : formatSessionCost(n);
  }
  if (!f.details.calls && !f.missing.calls) return 'No activity';
  if (m === 'perPrompt' && !f.prompts && !f.missing.prompts) return 'No prompts';
  return 'Unknown';
}
