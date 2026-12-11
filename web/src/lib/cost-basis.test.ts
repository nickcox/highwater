import { describe, expect, it } from 'vitest';
import { describeCostBasis } from './cost-basis';

describe('cost basis copy', () => {
  it.each(['piModelRates', 'sourceModelRates'] as const)(
    'labels %s as harness-recorded rather than provider billing',
    (basis) => {
      const copy = describeCostBasis(basis);
      expect(copy.label).toBe('Harness-recorded cost');
      expect(copy.totalLabel).toBe('Harness-recorded cost total');
      expect(copy.promptLabel).toBe('Harness-recorded prompt cost');
      const recorder = basis === 'piModelRates' ? 'Pi' : 'The harness';
      expect(copy.note).toBe(
        `${recorder} records cost using its configured model rates. $0 usually means the harness had no price for the model, such as on a subscription login.`,
      );
    },
  );

  it('keeps distinct pricing bases and provider-reported labels', () => {
    expect(describeCostBasis('piModelRates').basisLabel).toBe('Configured Pi model rates');
    expect(describeCostBasis('sourceModelRates').basisLabel).toBe('Configured harness model rates');
    expect(describeCostBasis('providerReported').label).toBe('Provider-reported cost');
    expect(describeCostBasis('unknown').label).toBe('Reported cost');
  });

  it('names Copilot credits as the basis for VS Code Copilot', () => {
    const copy = describeCostBasis('unknown', 'vscode-copilot');
    expect(copy.label).toBe('Copilot-recorded cost');
    expect(copy.basisLabel).toBe('Copilot credits, at $0.01 a credit');
  });
});
