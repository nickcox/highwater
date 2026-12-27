import { render, screen, within } from '@testing-library/svelte';
import { indexTestAnalysis } from '../testing/wire-analysis';
import { describe, expect, it } from 'vitest';
import { costAssessmentOf, costSummaryFor, testAnalysis } from '../context-river/test-data';
import { formatInteger } from '../context-river/format';
import SessionSummary from './SessionSummary.svelte';
import failed from '../../../../fixtures/analysis/failed-usage.json';
import { indexAnalysis } from '../analysis';
import type { WireSessionAnalysis } from '../types';

describe('SessionSummary', () => {
  it('does not show zero as the average when all turns are automated', () => {
    const analysis = testAnalysis();
    const empty = { count: 0, average: null, median: null, p90: null };
    analysis.userTurnStats = { calls: empty, costUsd: empty, elapsedMs: empty, estimatedTimes: 0 };
    const { unmount } = render(SessionSummary, { props: { indexed: indexTestAnalysis(analysis) } });
    expect(screen.getByText('Avg calls per user turn').parentElement).toHaveTextContent(
      'Unavailable',
    );
    expect(screen.getByText('No user-started turns.')).toBeInTheDocument();
    unmount();
  });

  it('keeps four essential metrics visible and moves diagnostics into Session details', () => {
    const indexed = indexTestAnalysis(testAnalysis());
    const { container } = render(SessionSummary, { props: { indexed } });

    expect(container.querySelectorAll('.primary-metrics > div')).toHaveLength(4);
    expect(screen.getByText('Model calls')).toBeInTheDocument();
    expect(screen.getByText('Avg calls per user turn').parentElement).toHaveTextContent(
      'Unavailable',
    );
    expect(screen.getByText(/User turn statistics unavailable/)).toBeInTheDocument();
    expect(screen.getByText('Peak context')).toBeInTheDocument();
    expect(container.querySelectorAll('.primary-metrics > div')[3]).toHaveTextContent(/^Cost/);
    expect(screen.queryByTestId('estimate-caveat')).not.toBeInTheDocument();

    const details = container.querySelector('details.session-details') as HTMLDetailsElement;
    expect(details.open).toBe(false);
    expect(details.querySelector('summary')).toHaveTextContent('Session details');
    expect(details).not.toHaveTextContent('Reported input not reconstructed');
    expect(details).not.toHaveTextContent('Residual median / maximum');
    expect(details).not.toHaveTextContent('Estimate quality');
    expect(details).toHaveTextContent('best-effort-tokenization');
    const indicator = container.querySelector('.estimate-level')!;
    expect(indicator).toHaveTextContent(/^Estimates: (good|partial|rough)/);
    expect(indicator.closest('details')).toBeNull();

    const columns = container.querySelector('.detail-columns')!;
    const groups = [...columns.querySelectorAll(':scope > section')];
    expect(groups).toHaveLength(3);
    expect(groups[0]).toHaveTextContent('Usage breakdown');
    expect(groups[0]).toHaveTextContent('Cache-read share');
    expect(groups[1]).toHaveTextContent('Session metadata');
    expect(groups[1]).not.toHaveTextContent('Source');
    expect(groups[2]).toHaveTextContent('Per user turn');
    const diagnostics = details.querySelector('details.diagnostics') as HTMLDetailsElement;
    expect(diagnostics.open).toBe(false);
    expect(diagnostics).toHaveTextContent('Tokenizer methods');
    expect(diagnostics).toHaveTextContent('Estimate coverage');
    expect(columns).not.toHaveTextContent('Tokenizer methods');
    expect(details).not.toHaveTextContent('Calls missing provider usage');
  });

  it.each([null, 'Example session'])('groups usage and metadata with title %s', (title) => {
    const analysis = testAnalysis();
    analysis.session.title = title;
    analysis.modelCalls[0].reportedPromptTokens = 123;
    analysis.session.reportedUsageCoverage.recordedCalls = 1;
    analysis.session.reportedUsageCoverage.missingCalls = 3;
    analysis.session.reportedPromptTokens = 123;
    analysis.session.reportedReasoningTokens = 3;
    const { container } = render(SessionSummary, {
      props: { indexed: indexTestAnalysis(analysis) },
    });

    const usage = within(container).getByText('Usage breakdown').parentElement!;
    expect(usage.querySelectorAll('dt')).toHaveLength(4);
    expect(within(usage).getByText('Input tokens').nextElementSibling).toHaveTextContent(/^123/);
    expect(within(usage).getByText('Output tokens').nextElementSibling).toHaveTextContent(/^8$/);
    expect(within(usage).getByText('Reasoning tokens').nextElementSibling).toHaveTextContent(/^3$/);

    const metadata = within(container).getByText('Session metadata').parentElement!;
    expect([...metadata.querySelectorAll('dt')].map((term) => term.textContent)).toEqual([
      'Provider',
      'Model',
      ...(title ? ['Title'] : []),
      'Working directory',
      'Compactions',
    ]);
    if (title) expect(metadata).toHaveTextContent(title);
    expect(within(metadata).getByText('Compactions').nextElementSibling?.textContent).toBe(
      formatInteger(analysis.compactions.length),
    );
  });

  it('shows billed cost with its call count and the calls without a price', () => {
    const { container } = render(SessionSummary, {
      props: { indexed: indexTestAnalysis(testAnalysis()) },
    });
    const cost = container.querySelectorAll('.primary-metrics > div')[3];
    expect(cost.querySelector('b')).toHaveTextContent(/^\D*0\.06 \(Partial\)$/);
    expect(cost.querySelector('.metric-note')).toHaveTextContent(/^3 calls/);
    expect(cost).toHaveTextContent('1 call without a price');
    expect(cost).not.toHaveTextContent('API-equivalent');
  });

  it('adds subscription calls to the cost and splits a mixed session underneath', () => {
    const analysis = testAnalysis();
    analysis.modelCalls[0].costAssessment = {
      ...costAssessmentOf('apiEquivalent', 1.5),
      amountHigh: 1.75,
    };
    analysis.modelCalls[1].costAssessment = {
      ...costAssessmentOf('unknown', null),
      classificationRule: 'failedAttempt',
    };
    analysis.session.costSummary = costSummaryFor(analysis.modelCalls);
    const { container } = render(SessionSummary, {
      props: { indexed: indexTestAnalysis(analysis) },
    });
    const cost = container.querySelectorAll('.primary-metrics > div')[3];
    expect(cost.querySelector('b')).toHaveTextContent(/^\D*1\.55–\D*1\.80$/);
    expect(cost.querySelector('.metric-note')).toHaveTextContent(/^3 calls/);
    expect(cost).toHaveTextContent(
      /\D*0\.05 billed per token · \D*1\.50–\D*1\.75 covered by a subscription/,
    );
    expect(cost).toHaveTextContent('1 failed attempt not counted');
    const note = container.querySelector('#session-cost-note');
    expect(note).toHaveTextContent('Prices from models.dev');
    const details = container.querySelector('details.session-details')!;
    expect(details.querySelector('.detail-columns')).not.toHaveTextContent(/cost/i);
    expect(details.querySelector('.diagnostics')).toHaveTextContent('3 of 4 calls');
    expect(details.querySelector('#recorded-cost-note')).toBeNull();
    const compact = render(SessionSummary, {
      props: { indexed: indexTestAnalysis(analysis), compact: true },
    });
    const metric = compact.container.querySelector('.compact-metrics .cost-metric');
    expect(metric).toHaveTextContent('1 failed attempt not counted');
    expect(metric).toHaveTextContent('covered by a subscription');
    expect(metric?.querySelector('b')).toHaveTextContent(cost.querySelector('b')!.textContent);
    expect(details).not.toHaveTextContent('Price data');
  });

  it('retains the supplied subtotal without claiming no call has a cost for unfamiliar rules', () => {
    const input = structuredClone(failed) as WireSessionAnalysis;
    for (const call of input.modelCalls)
      if (call.costAssessment.amount !== null)
        call.costAssessment.classificationRule = 'newRule' as never;
    const indexed = indexAnalysis(input);
    const { container } = render(SessionSummary, { props: { indexed } });
    const cost = container.querySelectorAll('.primary-metrics > div')[3];
    expect(indexed.analysis.session.costSummary.apiEquivalent.low).toBeCloseTo(0.00111, 8);
    expect(cost).toHaveTextContent('<$0.01');
    expect(cost).toHaveTextContent('4 calls');
    expect(cost).not.toHaveTextContent('No call has a known or estimated cost');
    expect(cost).toHaveTextContent(/classification.*unavailable/i);
    expect(cost).not.toHaveTextContent(/subscription|billed per token/i);
  });

  it('does not infer a billing split when only some classifications are understood', () => {
    const analysis = testAnalysis();
    analysis.modelCalls[0].costAssessment = costAssessmentOf('apiEquivalent', 1);
    analysis.modelCalls[0].costAssessment.billingMode = 'future' as never;
    analysis.session.costSummary = costSummaryFor(analysis.modelCalls);
    const { container } = render(SessionSummary, {
      props: { indexed: indexTestAnalysis(analysis) },
    });
    const metric = container.querySelector('.cost-metric');
    expect(metric).toHaveTextContent(/classification.*unavailable/i);
    expect(metric).not.toHaveTextContent(/subscription|billed per token/i);
  });

  it('shows an unknown cost when no call has one', () => {
    const analysis = testAnalysis();
    for (const call of analysis.modelCalls) call.costAssessment = costAssessmentOf('unknown', null);
    analysis.session.costSummary = costSummaryFor(analysis.modelCalls);
    const { container } = render(SessionSummary, {
      props: { indexed: indexTestAnalysis(analysis) },
    });
    const cost = container.querySelectorAll('.primary-metrics > div')[3];
    expect(cost.querySelector('b')).toHaveTextContent('Unknown');
    expect(cost).toHaveTextContent('4 calls without a price');
    const compact = render(SessionSummary, {
      props: { indexed: indexTestAnalysis(analysis), compact: true },
    });
    expect(compact.container.querySelector('.compact-metrics')).toHaveTextContent(
      'Cost (USD): Unknown',
    );
    expect(compact.container.querySelector('#session-cost-note')).toHaveTextContent(
      'No call has a known or estimated cost.',
    );
  });

  for (const source of [
    'pi',
    'claude-code',
    'codex',
    'copilot',
    'vscode-copilot',
    'opencode',
  ] as const) {
    it.each([
      { included: 1, failed: 0, ratio: 0, share: '0% · Partial' },
      { included: 2, failed: 1, ratio: 0.3, share: '30% · Partial' },
      { included: 2, failed: 2, ratio: 0, share: '0%' },
      { included: 4, failed: 0, ratio: 0.3, share: '30%' },
      { included: 0, failed: 0, ratio: null, share: 'Unknown' },
      { included: 1, failed: 0, ratio: null, share: 'Unknown' },
    ])(
      `shows ${source} coverage for $included included and $failed failed calls: $share`,
      ({ included, failed, ratio, share }) => {
        const analysis = testAnalysis();
        analysis.session.source = source;
        analysis.session.reportedUsageCoverage.failedAttemptCalls = failed;
        if (included + failed < 4) analysis.modelCalls[3].usage.input = null;
        Object.assign(analysis.economics, {
          cacheReadEligibleCalls: included,
          cacheReadRatio: ratio,
          cacheReadTokens: ratio === null ? null : ratio * 100,
          cacheReadPromptTokens: ratio === null ? null : 100,
        });
        const { container } = render(SessionSummary, {
          props: { indexed: indexTestAnalysis(analysis) },
        });
        const note = container.querySelector('#cache-read-share-note');
        expect(note).toHaveTextContent(`Calls included: ${included} / ${4 - failed}`);
        if (source === 'vscode-copilot') expect(note).toHaveTextContent('matched traces');
        expect(note?.closest('dt')?.nextElementSibling?.textContent?.trim()).toBe(share);
      },
    );
  }

  it.each([
    { included: 1, share: '30% · Partial' },
    { included: 0, share: 'Unknown' }, // Older analyses did not calculate OpenCode coverage.
  ])('shows $share for OpenCode with $included calls included', ({ included, share }) => {
    const analysis = testAnalysis();
    analysis.session.source = 'opencode';
    analysis.modelCalls[0].usage = {
      ...analysis.modelCalls[0].usage,
      input: 60,
      cacheRead: 30,
      cacheWrite: 10,
    };
    Object.assign(analysis.economics, {
      costBasis: 'sourceModelRates',
      cacheReadEligibleCalls: included,
      cacheReadTokens: included ? 30 : null,
      cacheReadPromptTokens: included ? 100 : null,
      cacheReadRatio: included ? 0.3 : null,
    });
    const { container } = render(SessionSummary, {
      props: { indexed: indexTestAnalysis(analysis) },
    });
    const note = container.querySelector('#cache-read-share-note');
    expect(note).toHaveTextContent('Only calls with all three recorded input counters qualify.');
    expect(note).toHaveTextContent(`Calls included: ${included} / 4.`);
    expect(note?.closest('dt')?.nextElementSibling).toHaveTextContent(share);
  });

  it('keeps a recorded zero in Diagnostics when the priced calls are estimates', () => {
    const analysis = testAnalysis();
    analysis.session.source = 'opencode';
    analysis.session.reportedCostTotal = 0;
    for (const call of analysis.modelCalls.slice(1))
      call.costAssessment = costAssessmentOf('estimated', 0.01);
    analysis.session.costSummary = costSummaryFor(analysis.modelCalls);
    const { container } = render(SessionSummary, {
      props: { indexed: indexTestAnalysis(analysis) },
    });
    expect(container.querySelector('.cost-metric')).toHaveTextContent('Estimated cost (USD)');
    expect(container.querySelector('.cost-metric b')).toHaveTextContent('$0.03 (Partial)');
    expect(container.querySelector('.diagnostics')).toHaveTextContent(
      /Cost recorded by OpenCode \(USD\).*\$0\.00.*3 of 4 calls/,
    );
    expect(container.querySelector('.detail-columns')).not.toHaveTextContent(/cost/i);
  });

  it.each([
    ['traceRecordsUnavailable', 'No matching call traces', false],
    ['traceRecordsIncomplete', 'Some calls have no matching trace', false],
    ['traceRecordsUnreadable', 'Could not read the VS Code Copilot Chat trace database', true],
  ])('shows a visible session notice for %s', (code, title, warning) => {
    const analysis = testAnalysis();
    analysis.reconstruction = { status: 'partial', explanationCodes: [code] };
    const { container } = render(SessionSummary, {
      props: { indexed: indexTestAnalysis(analysis) },
    });
    const notice = container.querySelector('.trace-notice');
    expect(notice).toHaveTextContent(title);
    expect(notice).toHaveTextContent(/timing and detailed token usage are unavailable/i);
    expect(notice).not.toHaveTextContent(/expired|gone/i);
    expect(notice?.classList.contains('unreadable')).toBe(warning);
  });

  it.each([
    ['pi', true, true],
    ['opencode', false, false],
    ['claude-code', false, false],
    ['codex', false, false],
    ['copilot', true, false],
    ['vscode-copilot', false, false],
    ['pi', undefined, true],
  ] as const)(
    'shows audited cost component coverage for %s (%s) only when it applies',
    (source, fact, visible) => {
      const analysis = testAnalysis();
      analysis.session.source = source;
      analysis.session.recordsCostComponents = fact;
      const { container } = render(SessionSummary, {
        props: { indexed: indexTestAnalysis(analysis) },
      });
      const diagnostics = container.querySelector('.diagnostics');
      if (visible) expect(diagnostics).toHaveTextContent('component coverage');
      else expect(diagnostics).not.toHaveTextContent('component coverage');
    },
  );

  it('has no own-total row when the harness recorded none', () => {
    const { container } = render(SessionSummary, {
      props: { indexed: indexTestAnalysis(testAnalysis()) },
    });
    expect(container).not.toHaveTextContent('own total');
  });

  it('shows framing-based reconciliation only when some call supports it', () => {
    const analysis = testAnalysis();
    analysis.session.reconciliationComparableCalls = 2;
    analysis.session.reconciliationCompleteCalls = 1;
    analysis.session.medianAbsoluteResidualPercent = 0.02;
    const { container } = render(SessionSummary, {
      props: { indexed: indexTestAnalysis(analysis) },
    });
    const details = container.querySelector('details.session-details')!;
    expect(details).toHaveTextContent('Residual median / maximum');
    expect(details).toHaveTextContent('1 / 2');
    expect(details).not.toHaveTextContent('Reported input not reconstructed');
  });

  it('uses the declared cost basis for non-Pi session copy', () => {
    const analysis = testAnalysis();
    analysis.session.source = 'other-source';
    analysis.economics.costBasis = 'providerReported';
    const indexed = indexTestAnalysis(analysis);
    const { container } = render(SessionSummary, { props: { indexed } });

    expect(container).toHaveTextContent('Provider-reported cost');
    expect(container).toHaveTextContent('Provider-reported');
    expect(container).not.toHaveTextContent('Harness-recorded cost');
    expect(container).not.toHaveTextContent('configured Pi model rates');
  });
});

describe('SessionSummary related sessions', () => {
  const listed = (id: string, displayName: string, parentReference: string | null = null) => ({
    id,
    displayName,
    fileName: '',
    workingDirectory: null,
    startedAt: null,
    byteSize: null,
    modifiedAt: null,
    parentReference,
    subagentType: parentReference ? 'Explore' : undefined,
  });
  const sessions = [
    listed('parent', 'Parent task'),
    listed('child-1', 'Explore the code', 'parent'),
    listed('child-2', 'Check the tests', 'parent'),
  ];

  it("lists a session's child sessions", () => {
    const indexed = indexTestAnalysis(testAnalysis());
    render(SessionSummary, { props: { indexed, sessionId: 'parent', sessions } });
    expect(screen.getByText('2 child sessions')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Explore the code · Explore' })).toHaveAttribute(
      'href',
      '#/session/child-1',
    );
  });

  it('links a child session to the tool call in its parent that started it', () => {
    const indexed = indexTestAnalysis(testAnalysis());
    const { container } = render(SessionSummary, {
      props: { indexed, sessionId: 'child-1', sessions },
    });
    const relations = container.querySelector('.session-relations')!;
    expect(
      within(relations as HTMLElement).getByRole('link', { name: 'Parent task' }),
    ).toHaveAttribute('href', '#/session/parent?child=child-1');
    expect(relations.querySelector('details')).toBeNull();
  });

  it('links an ordinary fork to its source session without a tool-call jump', () => {
    const indexed = indexTestAnalysis(testAnalysis());
    const fork = { ...listed('fork', 'Forked task'), forkedFromReference: 'parent' };
    const { container } = render(SessionSummary, {
      props: { indexed, sessionId: 'fork', sessions: [...sessions, fork] },
    });
    const summary = within(container);
    expect(summary.getByText('Forked from')).toBeInTheDocument();
    expect(summary.getByRole('link', { name: 'Parent task' })).toHaveAttribute(
      'href',
      '#/session/parent',
    );
  });
});

describe('SessionSummary in a narrow view', () => {
  it.each([undefined, null, 0, 1.5, 999, 1])(
    'shows plain maxima without a usable destination (%s)',
    (maxFirstCall) => {
      const analysis = testAnalysis();
      const row = { count: 1, average: 0, median: 0, p90: 0, max: 0, maxFirstCall };
      const indexed = indexTestAnalysis(analysis);
      // Exercise the component's fallback independently of wire validation.
      indexed.analysis.userTurnStats = {
        calls: row,
        costUsd: row,
        elapsedMs: row,
        estimatedTimes: 0,
      };
      const { container } = render(SessionSummary, {
        props: {
          indexed,
          onInspectCall: maxFirstCall === 1 ? undefined : () => {},
        },
      });
      container.querySelector('summary')!.click();
      const table = within(container).getByRole('table');
      expect(within(table).queryByRole('button', { name: /maximum/ })).toBeNull();
      expect(table.querySelector('tbody td:last-child')).toHaveTextContent('0');
    },
  );

  it('shows the four main figures in a compact row', () => {
    const analysis = testAnalysis();
    analysis.userTurnStats = {
      calls: { count: 2, average: 1.5, median: 1.5, p90: 2 },
      costUsd: { count: 1, average: 0.005, median: 0.005, p90: 0.005 },
      elapsedMs: { count: 1, average: 62500, median: 62500, p90: 62500 },
      estimatedTimes: 1,
    };
    const indexed = indexTestAnalysis(analysis);
    const { container } = render(SessionSummary, { props: { indexed, compact: true } });
    container.querySelector('summary')!.click();
    const table = screen.getByRole('table', { name: 'Per user turn · 2 turns' });
    expect(within(table).getAllByRole('columnheader')).toHaveLength(3);
    expect(within(table).getAllByRole('rowheader')).toHaveLength(3);
    expect(within(table).getByRole('row', { name: /Cost/ })).toHaveTextContent('<$0.01');
    expect(within(table).getByText(/Cost available for 1 of 2 turns/)).not.toBeVisible();
    expect(within(table).getByText(/Elapsed time available for 1 of 2 turns/)).not.toBeVisible();
    expect(within(table).getByRole('row', { name: /Elapsed/ })).toHaveTextContent('1m 3s');
    expect(within(table).getByText(/1 estimated/)).not.toBeVisible();
    expect(container.querySelector('.primary-metrics')).toBeNull();
    const parts = [...container.querySelectorAll('.compact-metrics > *')].map((part) =>
      part.textContent.replace(/\s+/g, ' ').trim(),
    );
    expect(parts).toHaveLength(4);
    expect(parts[0]).toBe(`${formatInteger(indexed.analysis.modelCalls.length)} calls`);
    expect(parts[1]).toBe('Avg calls per user turn: 1.5');
    expect(parts[2]).toBe('Peak context: 95');
    expect(parts[3]).toMatch(/^Cost \(USD\): /);
    expect(container.querySelector('details.session-details')).not.toBeNull();
  });
});
