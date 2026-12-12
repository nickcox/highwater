import { describe, expect, it } from 'vitest';
import {
  costKindLabel,
  costRateLine,
  costRuleText,
  formatAssessedCost,
  formatCostSubtotal,
  recordedByHarnessLine,
  sessionCost,
  sessionCostCopy,
  sessionCostCoverage,
} from './cost-assessment';
import { costAssessmentOf, costSummaryFor, testAnalysis } from './context-river/test-data';

describe('session cost help', () => {
  const recorded = { costAssessment: costAssessmentOf('recorded', 1) };
  const estimated = { costAssessment: costAssessmentOf('estimated', 2) };
  const subscription = { costAssessment: costAssessmentOf('apiEquivalent', 3) };
  const free = { costAssessment: costAssessmentOf('free', 0) };
  it.each(['codex', 'claude-code'])('does not assume a subscription for %s', (source) => {
    expect(sessionCostCopy(source, [subscription])).toMatchObject({
      label: 'Estimated cost (USD)',
      help: 'Estimated at API prices. Your subscription may cover this usage.',
    });
  });
  it.each(['pi', 'opencode'])('distinguishes model prices and API estimates for %s', (source) => {
    const mixed = sessionCostCopy(source, [recorded, estimated, subscription]);
    expect(mixed.label).toBe('Cost (USD)');
    expect(mixed.help).toContain('configured model prices');
    expect(mixed.help).toContain('Highwater estimates missing or zero costs at API prices.');
    expect(mixed.help).toContain('Subscription usage is shown at API prices.');
    expect(mixed.help).not.toContain('charge');
    expect(sessionCostCopy(source, [estimated, subscription, free]).label).toBe(
      'Estimated cost (USD)',
    );
    expect(sessionCostCopy(source, [free])).toMatchObject({
      label: 'Cost (USD)',
      showPrices: true,
    });
  });
  it.each(['copilot', 'vscode-copilot'])(
    'explains credits and missing charges for %s',
    (source) => {
      expect(sessionCostCopy(source, [recorded]).help).toBe(
        'Highwater values recorded Copilot credits at US$0.01 each.',
      );
      expect(sessionCostCopy(source, [recorded, estimated]).help).toContain(
        'Highwater estimates missing or zero costs at API prices.',
      );
      expect(sessionCostCopy(source, [estimated]).help).not.toContain('credits');
    },
  );
});

describe('cost assessment wording', () => {
  it('shows Claude Code calls at the API rate without claiming a subscription', () => {
    const subscription = {
      ...costAssessmentOf('apiEquivalent', 1),
      billingMode: 'subscription' as const,
      classificationRule: 'billingModeTable' as const,
    };
    expect(costRuleText(subscription, 'claude-code')).toBe("At Anthropic's API rate.");
    expect(costKindLabel(subscription, 'claude-code')).toBe('API rate');
    expect(costRuleText(subscription, 'pi')).toMatch(/covered by a subscription/);
    expect(costKindLabel(subscription, 'pi')).toBe('Covered by a subscription');
  });

  it('formats recorded and estimated costs without an approximation symbol', () => {
    expect(formatAssessedCost(costAssessmentOf('recorded', 0.25))).not.toContain('≈');
    expect(formatAssessedCost(costAssessmentOf('estimated', 0.25))).toMatch(/^\D*0\.25$/);
    expect(formatAssessedCost({ ...costAssessmentOf('apiEquivalent', 1), amountHigh: 2 })).toMatch(
      /^\D*1\.00–\D*2\.00$/,
    );
    expect(formatAssessedCost(costAssessmentOf('unknown', null))).toBe('Unknown');
    expect(formatCostSubtotal({ low: null, high: null, calls: 0 })).toBe('Unknown');
  });

  it('describes a rate by provider, date and how the date is known', () => {
    const cost = costAssessmentOf('estimated', 1);
    expect(costRateLine(cost)).toBe(
      'test rate for m, its first listed rate (date recorded by models.dev, which may lag the provider)',
    );
    const subscription = costAssessmentOf('apiEquivalent', 1);
    subscription.rate!.labEquivalent = false;
    expect(costRateLine(subscription)).toMatch(/^test API rate for m/);
    expect(costRateLine(costAssessmentOf('recorded', 1))).toBeNull();
  });

  it('repeats the recorded figure only when it differs from the amount shown', () => {
    const pi = { ...costAssessmentOf('apiEquivalent', 4), recordedByHarness: 4.9 };
    expect(recordedByHarnessLine(pi, 'pi')).toMatch(/^Recorded by Pi: \D*4\.90$/);
    expect(recordedByHarnessLine({ ...pi, recordedByHarness: 4 }, 'pi')).toBeNull();
    expect(recordedByHarnessLine(costAssessmentOf('recorded', 1), 'pi')).toBeNull();
    expect(recordedByHarnessLine({ ...pi, recordedByHarness: 0 }, 'future')).toMatch(
      /^Recorded by the agent/,
    );
  });

  it('shows one cost, split only when billed and subscription calls are mixed', () => {
    const analysis = testAnalysis();
    const billedOnly = sessionCost(costSummaryFor(analysis.modelCalls))!;
    expect(sessionCostCopy(analysis.session.source, analysis.modelCalls).label).toBe('Cost (USD)');
    expect(billedOnly.split).toBeNull();
    analysis.modelCalls[0].costAssessment = costAssessmentOf('apiEquivalent', 2);
    const summary = costSummaryFor(analysis.modelCalls);
    const mixed = sessionCost(summary)!;
    expect(mixed.note).toBe(
      `${analysis.modelCalls.length} call${analysis.modelCalls.length === 1 ? '' : 's'}`,
    );
    expect(mixed.value).toBe(
      formatCostSubtotal({
        low: (summary.billed.low ?? 0) + (summary.apiEquivalent.low ?? 0),
        high: (summary.billed.high ?? 0) + (summary.apiEquivalent.high ?? 0),
        calls: summary.billed.calls + summary.apiEquivalent.calls,
      }),
    );
    expect(mixed.split).toMatch(/billed per token · .* covered by a subscription$/);
    expect(sessionCostCoverage(summary)).toBeNull();
    expect(
      sessionCost({
        ...summary,
        billed: { low: null, high: null, calls: 0 },
        apiEquivalent: { low: null, high: null, calls: 0 },
      }),
    ).toBeNull();
  });

  it("describes Copilot's recorded credits", () => {
    const recorded = {
      ...costAssessmentOf('recorded', 0.0045),
      classificationRule: 'recordedCost' as const,
    };
    expect(costRuleText(recorded, 'vscode-copilot')).toBe(
      'Billed per token; this is what VS Code Copilot Chat recorded charging, in credits at $0.01 each.',
    );
  });
});
