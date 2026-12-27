import { AnalysisValidationError } from './analysis-validation';
import { record } from './analysis-shape';
import type { CostAssessment, CostSubtotal, CostSummary } from './types';

const KINDS = new Set(['recorded', 'estimated', 'apiEquivalent', 'free', 'unknown']);
const RULES = new Set([
  'recordedCost',
  'billingModeTable',
  'opencodeZeroWithListedPrice',
  'perTokenDefault',
  'failedAttempt',
  'missingTime',
  'noPrice',
  'missingUsage',
]);
const BASES = new Set(['documented', 'firstObserved', 'modelsDevCommit']);
const code = (v: unknown) => typeof v === 'string' && v.trim() !== '';
const amount = (v: number | null) => v === null || (Number.isFinite(v) && v >= 0);
const count = (v: number) => Number.isSafeInteger(v) && v >= 0;
const date = (v: unknown) => typeof v === 'string' && Number.isFinite(Date.parse(v));

export function displayCost(cost: CostAssessment): CostAssessment {
  if (
    !record(cost) ||
    !code(cost.kind) ||
    !code(cost.classificationRule) ||
    (cost.billingMode !== null && !code(cost.billingMode)) ||
    !amount(cost.amount) ||
    !amount(cost.recordedByHarness) ||
    !amount(cost.amountHigh) ||
    (cost.amountHigh !== null && (cost.amount === null || cost.amountHigh < cost.amount)) ||
    (KINDS.has(cost.kind) && (cost.kind === 'unknown') !== (cost.amount === null))
  )
    throw new AnalysisValidationError('Invalid cost assessment');
  const { rate } = cost;
  if (
    rate !== null &&
    (!record(rate) ||
      typeof rate.provider !== 'string' ||
      typeof rate.model !== 'string' ||
      typeof rate.source !== 'string' ||
      typeof rate.labEquivalent !== 'boolean' ||
      !code(rate.startBasis) ||
      (rate.validFrom !== null && !date(rate.validFrom)))
  )
    throw new AnalysisValidationError('Invalid cost rate');
  if (
    !KINDS.has(cost.kind) ||
    !RULES.has(cost.classificationRule) ||
    (cost.billingMode !== null && !['subscription', 'perToken'].includes(cost.billingMode))
  ) {
    return {
      ...cost,
      kind: 'unknown',
      amount: null,
      amountHigh: null,
      billingMode: null,
      rate: null,
    };
  }
  return rate && !BASES.has(rate.startBasis) ? { ...cost, rate: null } : cost;
}

function assertSubtotal(subtotal: CostSubtotal, description: string) {
  if (
    !record(subtotal) ||
    !count(subtotal.calls) ||
    !amount(subtotal.low) ||
    !amount(subtotal.high) ||
    (subtotal.low === null) !== (subtotal.high === null) ||
    (subtotal.low !== null && (subtotal.calls === 0 || subtotal.high! < subtotal.low))
  )
    throw new AnalysisValidationError(`Invalid ${description} cost subtotal`);
}
export function assertCostSummary(summary: CostSummary) {
  if (!record(summary)) throw new AnalysisValidationError('Session has no cost summary');
  assertSubtotal(summary.billed, 'billed');
  assertSubtotal(summary.apiEquivalent, 'API-equivalent');
  const data = summary.priceData;
  if (
    !count(summary.unknownCalls) ||
    !count(summary.failedAttemptCalls) ||
    !record(data) ||
    typeof data.modelsDevCommit !== 'string' ||
    !date(data.modelsDevCommittedAt) ||
    (data.amendmentsImportedFrom !== null && typeof data.amendmentsImportedFrom !== 'string')
  )
    throw new AnalysisValidationError('Invalid cost summary');
}
