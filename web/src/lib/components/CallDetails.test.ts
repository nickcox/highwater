import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { indexTestAnalysis } from '../testing/wire-analysis';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { tick } from 'svelte';
import { costAssessmentOf, costSummaryFor, testAnalysis } from '../context-river/test-data';
import type { ModelCall } from '../types';
import CallDetails from './CallDetails.svelte';
import TurnDetails from './TurnDetails.svelte';
import copilot from '../../../../fixtures/analysis/copilot-economics.json';
import { indexAnalysis } from '../analysis';
import type { WireSessionAnalysis } from '../types';

it.each([null, undefined, 'newPolicy'])(
  'suppresses interpreted figures for policy %s',
  (policyId) => {
    const input = structuredClone(copilot) as WireSessionAnalysis;
    if (policyId === undefined) Reflect.deleteProperty(input.modelCalls[1].economics, 'policyId');
    else input.modelCalls[1].economics.policyId = policyId;
    const indexed = indexAnalysis(input);
    const call = indexed.analysis.modelCalls[1];
    const { container } = render(CallDetails, { props: { indexed, call, pinned: true } });
    const breakdown = container.querySelector('.usage-breakdown')!;
    expect(breakdown).toHaveTextContent('Cache write (raw field)');
    expect(breakdown).toHaveTextContent('Unsupported policy');
    expect(breakdown).not.toHaveTextContent(/99\.995%|0\.005%/);
    expect(screen.getByText('Input cost recorded by Pi').nextElementSibling).toHaveTextContent(
      'Unsupported policy',
    );
    expect(call.economics).toMatchObject({
      cacheReadRatio: null,
      cacheWriteRatio: null,
      freshRatio: null,
      piPromptCost: null,
      cacheRatioDiscontinuity: null,
    });
    expect(call.usage).toEqual(input.modelCalls[1].usage);
  },
);

afterEach(cleanup);

it.each([
  ['o200k', 'assumed-gpt6-o200k-base', 'modelTokenizer', 'o200k_base (assumed)'],
  ['o200k', 'tiktoken-o200k-base', 'modelTokenizer', 'o200k_base'],
  ['cl100k', 'tiktoken-cl100k-base', 'modelTokenizer', 'cl100k_base'],
  [
    'unicode-scalar-div-4',
    'forced-character-heuristic',
    'characterHeuristic',
    'Character-based approximation',
  ],
  [
    'unicode-scalar-div-4',
    'provider-api-serialization-estimate',
    'apiSerializationEstimate',
    'Estimated API serialisation · Character-based approximation',
  ],
  [
    'ctok-claude-v4.7',
    'claude-v4.7-ctok',
    'apiSerializationEstimate',
    'Estimated API serialisation · Reconstructed tokeniser (ctok) for Claude Opus 4.7',
  ],
  [
    'gemma4-gemini',
    'gemini-4-gemma4-vocabulary',
    'apiSerializationEstimate',
    'Estimated API serialisation · Gemma 4 vocabulary; Gemini 4 counts differ slightly, especially for code and whitespace',
  ],
  ['future-family', 'future-rule', 'modelTokenizer', 'Model tokeniser (family unavailable)'],
  ['unavailable', 'no-matched-tokenizer', 'unavailable', 'Unavailable'],
] as const)(
  'explains call token estimation for %s with rule %s',
  (tokenizerFamily, rule, method, expected) => {
    const indexed = indexTestAnalysis(testAnalysis());
    const call = indexed.analysis.modelCalls[0];
    Object.assign(indexed.analysis.tokenAnalysis.profiles[0], { tokenizerFamily, rule, method });
    const view = render(CallDetails, { props: { call, indexed } });
    expect(view.container.querySelector('.call-details header')).toHaveTextContent('test / m');
    expect(screen.getByText('Token estimation').nextElementSibling?.textContent?.trim()).toBe(
      expected,
    );
    expect(screen.queryByText('Model / tokenizer')).toBeNull();
  },
);

it('does not expose a missing profile ID in the token estimation row', () => {
  const indexed = indexTestAnalysis(testAnalysis());
  const call = indexed.analysis.modelCalls[0];
  call.tokenizationProfileId = 'missing-profile-id';
  const view = render(CallDetails, { props: { call, indexed } });
  expect(screen.getByText('Token estimation').nextElementSibling).toHaveTextContent(
    /^Unavailable$/,
  );
  expect(view.container).not.toHaveTextContent('missing-profile-id');
});

it('copies only call identifiers and codes, ignoring late clipboard results after a selection change', async () => {
  const indexed = indexTestAnalysis(testAnalysis());
  const [first, , third] = indexed.analysis.modelCalls;
  first.tokenAnalysis.explanationCodes = ['future-token-note'];
  first.economics.explanationCodes = ['future-cost-note'];
  let finish!: () => void;
  const writeText = vi
    .fn<(value: string) => Promise<void>>()
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    )
    .mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  try {
    const view = render(CallDetails, { props: { call: first, indexed } });
    await fireEvent.click(view.container.querySelector('.call-diagnostics summary')!);
    const copy = () =>
      fireEvent.click(screen.getByRole('button', { name: 'Copy diagnostic details' }));
    expect(screen.getByText('future-token-note')).toBeInTheDocument();
    expect(screen.getByText('future-cost-note')).toBeInTheDocument();
    expect(writeText).not.toHaveBeenCalled();
    await copy();
    expect(JSON.parse(writeText.mock.calls[0][0])).toEqual({
      callIndex: 1,
      sourceRecordId: first.sourceRecordId,
      tokenizationProfileId: first.tokenizationProfileId,
      policyId: first.economics.policyId,
      compactionBefore: null,
      summaryCompactionIds: [],
      toolCallIds: ['tool-1'],
      explanationCodes: ['future-token-note'],
      economicsExplanationCodes: ['future-cost-note'],
    });
    await view.rerender({ call: third });
    finish();
    await tick();
    expect(screen.queryByText('Diagnostic details copied.')).toBeNull();
    await copy();
    expect(JSON.parse(writeText.mock.calls[1][0])).toMatchObject({
      callIndex: 3,
      compactionBefore: 'compact-1',
      toolCallIds: [],
    });
    expect(screen.getByText('Diagnostic details copied.')).toBeInTheDocument();
    await view.rerender({ call: first });
    expect(screen.queryByText('Diagnostic details copied.')).toBeNull();
  } finally {
    vi.unstubAllGlobals();
  }
});

it.each([
  [null, null, 0, 2, 0, 'Unknown', 'No call in this turn has recorded usage.'],
  [null, 560, 1, 1, 0, '560', '1 of 2 calls'],
  [600, null, 1, 0, 1, '600', '1 of 2 calls · 1 failed attempt not recorded'],
] as const)(
  'shows input and coverage without redundant unknown or zero counts (%s, %s)',
  (first, last, recordedCalls, missingCalls, failedAttemptCalls, input, coverage) => {
    const analysis = testAnalysis();
    const turn = {
      firstCall: 1,
      lastCall: 2,
      prompt: null,
      promptItemId: null,
      durationMs: null,
      status: 'completed' as const,
      combinedCalls: false,
      summary: {
        reportedPromptTokens: null,
        reportedCompletionTokens: null,
        reportedReasoningTokens: null,
        reportedUsageCoverage: { recordedCalls, missingCalls, failedAttemptCalls },
        costSummary: analysis.session.costSummary,
        firstCallInputTokens: first,
        lastCallInputTokens: last,
      },
    };
    render(TurnDetails, { props: { turn, callIndex: 1, indexed: indexTestAnalysis(analysis) } });
    const disclosure = screen.getByText('Whole turn').closest('details')!;
    expect(disclosure.querySelectorAll('dd')[1]).toHaveTextContent(input);
    expect(disclosure).toHaveTextContent(coverage);
    expect(disclosure).not.toHaveTextContent('Unknown → Unknown');
    expect(disclosure).not.toHaveTextContent('0 failed attempts');
    expect(disclosure).not.toHaveTextContent('0 calls');
    expect(disclosure).not.toHaveTextContent('Failed tool calls');
  },
);

it.each([null, 1, 2, 4])(
  'keeps the turn subtotal and checks only its calls for unfamiliar billing (call %s)',
  (changedCall) => {
    const analysis = testAnalysis();
    const calls = analysis.modelCalls;
    calls[0].costAssessment = costAssessmentOf('recorded', 1);
    calls[1].costAssessment = costAssessmentOf('recorded', 0.03);
    calls[2].costAssessment = costAssessmentOf('unknown', null);
    calls[3].costAssessment = costAssessmentOf('apiEquivalent', 0.00018);
    analysis.turns = [
      {
        firstCall: 2,
        lastCall: 4,
        prompt: null,
        durationMs: null,
        status: 'completed',
        combinedCalls: false,
        summary: {
          reportedPromptTokens: 300,
          reportedCompletionTokens: 30,
          reportedReasoningTokens: null,
          reportedUsageCoverage: { recordedCalls: 3, missingCalls: 0, failedAttemptCalls: 0 },
          costSummary: costSummaryFor(calls.slice(1)),
          firstCallInputTokens: 100,
          lastCallInputTokens: 100,
        },
      },
    ];
    if (changedCall) calls[changedCall - 1].costAssessment.billingMode = 'future' as never;
    const indexed = indexTestAnalysis(analysis);
    render(TurnDetails, { props: { indexed, turn: indexed.analysis.turns![0], callIndex: 3 } });
    const disclosure = screen.getByText('Whole turn').closest('details')!;
    expect(disclosure.querySelector('dd')).toHaveTextContent('0.03');
    if (changedCall === 2 || changedCall === 4)
      expect(disclosure).not.toHaveTextContent(/billed per token|covered by a subscription/);
    else
      expect(disclosure).toHaveTextContent(
        /0\.03 billed per token · .*0\.01 covered by a subscription/,
      );
  },
);

for (const status of ['completed', 'unfinished'] as const) {
  it(`shows whole-turn subtotals for a ${status} turn with partial cost`, async () => {
    const analysis = testAnalysis();
    analysis.turns = [
      {
        firstCall: 1,
        lastCall: 1,
        prompt: 'Request',
        promptItemId: null,
        durationMs: null,
        status,
        combinedCalls: false,
        summary: {
          reportedPromptTokens: 100,
          reportedCompletionTokens: 30,
          reportedReasoningTokens: null,
          reportedUsageCoverage: { recordedCalls: 1, missingCalls: 1, failedAttemptCalls: 0 },
          costSummary: { ...analysis.session.costSummary, unknownCalls: 1 },
          firstCallInputTokens: 100,
          lastCallInputTokens: 150,
        },
      },
    ];
    analysis.modelCalls[0].toolCallsAfter[0].failed = true;
    const indexed = indexTestAnalysis(analysis);
    render(CallDetails, { props: { call: analysis.modelCalls[0], indexed, pinned: true } });
    const label = screen.getByText(status === 'unfinished' ? 'So far' : 'Whole turn');
    const disclosure = label.closest('details')!;
    expect(disclosure.open).toBe(false);
    await fireEvent.click(label);
    expect(disclosure).toHaveTextContent('100 → 150');
    expect(disclosure).toHaveTextContent('Output tokens 30');
    expect(disclosure).toHaveTextContent('Failed tool calls 1');
    expect(disclosure).not.toHaveTextContent('Tools run most');
    expect(disclosure).toHaveTextContent('1 call without a price');
  });
}

function renderCall(addedItemIds: string[], droppedItemIds: string[]) {
  const indexed = indexTestAnalysis(testAnalysis());
  const call = indexed.analysis.modelCalls[0];
  call.addedItemIds = addedItemIds;
  call.droppedItemIds = droppedItemIds;
  call.transitionItemCounts.added = addedItemIds.length;
  call.transitionItemCounts.dropped = droppedItemIds.length;
  return render(CallDetails, { props: { call, indexed, pinned: true } });
}

describe('CallDetails transition metrics', () => {
  it('withholds shares when the context change subtotal overflows', () => {
    const indexed = indexTestAnalysis(testAnalysis());
    const call = indexed.analysis.modelCalls[0];
    indexed.itemById.get('a')!.tokenEstimates[0].tokens = Number.MAX_SAFE_INTEGER;
    indexed.itemById.get('retained')!.tokenEstimates[0].tokens = 75;
    call.addedItemIds = ['a', 'retained'];
    call.droppedItemIds = [];
    render(CallDetails, { props: { indexed, call, pinned: true } });
    const items = screen.getAllByRole('button', { name: /^Select added item/, hidden: true });
    expect(items).toHaveLength(2);
    for (const item of items) {
      expect(item).toHaveAttribute(
        'title',
        expect.stringContaining('added token total exceeds supported numeric range'),
      );
    }
  });

  it('marks token-based metrics that include partial estimates', () => {
    const indexed = indexTestAnalysis(testAnalysis());
    const call = indexed.analysis.modelCalls[1];
    call.tokenAnalysis.retainedTokens = 40;
    Object.assign(call.tokenAnalysis, { churn: 0.25 });
    call.tokenAnalysis.metricsIncludePartialEstimates = true;
    render(CallDetails, { props: { call, indexed, pinned: true } });
    expect(screen.getByText('Retained tokens').nextElementSibling).toHaveTextContent('≈ 40');
    expect(screen.queryByText('Calculated churn')).toBeNull();
    expect(screen.queryByText('Estimate basis')).toBeNull();
  });

  it.each([
    ['cache-warm', 'Cache warming'],
    ['usage:extension_check', 'extension_check'],
  ])('names %s beside the call number', (reason, label) => {
    const indexed = indexTestAnalysis(testAnalysis());
    const call = indexed.analysis.modelCalls[1];
    call.stopReason = reason;
    render(CallDetails, { props: { call, indexed, pinned: true } });
    expect(screen.getByRole('heading', { name: `Pinned call 2 · ${label}` })).toBeInTheDocument();
  });

  it('explains why Pi repeated the request', () => {
    const indexed = indexTestAnalysis(testAnalysis());
    const call = indexed.analysis.modelCalls[1];
    call.stopReason = 'cache-warm';
    render(CallDetails, { props: { call, indexed, pinned: true } });
    expect(
      screen.getByText(/Pi repeated the previous request to keep the prompt cache from expiring/),
    ).toBeInTheDocument();
  });

  it("says when a call is a compaction's own call", () => {
    const indexed = indexTestAnalysis(testAnalysis());
    const call = indexed.analysis.modelCalls[1];
    call.stopReason = 'compaction-call';
    render(CallDetails, { props: { call, indexed, pinned: true } });
    expect(
      screen.getByText(
        "The compaction's own call, which wrote the summary that replaced the context.",
      ),
    ).toBeInTheDocument();
  });

  it("says when a compaction names a call as its own, whatever the call's stop reason", () => {
    const analysis = testAnalysis();
    analysis.compactions[0].details = { ...analysis.compactions[0].details, summaryCall: 2 };
    const indexed = indexTestAnalysis(analysis);
    render(CallDetails, {
      props: { call: indexed.analysis.modelCalls[1], indexed, pinned: true },
    });
    expect(
      screen.getByText(
        "The compaction's own call, which wrote the summary that replaced the context.",
      ),
    ).toBeInTheDocument();
  });

  it('leaves complete-estimate metrics and unknown values unmarked', () => {
    const indexed = indexTestAnalysis(testAnalysis());
    const call = indexed.analysis.modelCalls[1];
    call.tokenAnalysis.retainedTokens = 40;
    render(CallDetails, { props: { call, indexed, pinned: true } });
    expect(screen.getByText('Retained tokens').nextElementSibling).toHaveTextContent(/^40$/);
    expect(screen.queryByText('Estimate basis')).toBeNull();
  });
});

describe('CallDetails input comparison', () => {
  it('shows an approximate comparison instead of empty reconciliation rows', () => {
    const indexed = indexTestAnalysis(testAnalysis());
    const call = indexed.analysis.modelCalls[1];
    call.reportedUsageCompleteness = 'complete';
    call.reportedPromptTokens = call.tokenAnalysis.calculatedVisibleTokens! + 50;
    render(CallDetails, { props: { call, indexed, pinned: true } });
    expect(
      screen.getByText('Reported input minus calculated context').nextElementSibling,
    ).toHaveTextContent('50 tokens');
    expect(screen.queryByText('Residual')).toBeNull();
    expect(screen.queryByText('Calculated request')).toBeNull();
    expect(screen.queryByText('Reconciliation status')).toBeNull();
  });
});

describe('CallDetails change lists', () => {
  it('shows recorded output independently of normalized completion totals', () => {
    const indexed = indexTestAnalysis(testAnalysis());
    const call = indexed.analysis.modelCalls[0];
    call.reportedPromptTokens = 12345;
    call.reportedCompletionTokens = 999;
    call.usage.recordedOutput = 678;
    call.usage.reasoning = 50;
    const { container } = render(CallDetails, { props: { call, indexed, pinned: true } });
    const metrics = container.querySelector('.essential-metrics')!;
    expect([...metrics.querySelectorAll('dt')].map((node) => node.textContent)).toContain('Input');
    expect([...metrics.querySelectorAll('dt')].map((node) => node.textContent)).not.toContain(
      'Prompt',
    );
    expect(screen.getByText('Input').nextElementSibling).toHaveTextContent('12.3K');
    expect(screen.getByText('Recorded output').nextElementSibling).toHaveTextContent('678');
    expect(screen.getByText('Recorded reasoning').nextElementSibling).toHaveTextContent('50');
    expect(metrics).not.toHaveTextContent('999');
    expect(
      screen.getByText('Completion total (including reasoning)').nextElementSibling,
    ).toHaveTextContent('999');
  });

  it.each(['pi', 'opencode', 'future-harness'])(
    'renders the same recorded counters for %s without a harness-specific display',
    (source) => {
      const indexed = indexTestAnalysis(testAnalysis());
      indexed.analysis.session.source = source;
      const call = indexed.analysis.modelCalls[0];
      call.reportedCompletionTokens = null;
      call.usage.output = null;
      call.usage.recordedOutput = 20;
      call.usage.reasoning = 10;
      call.usage.outputReasoningRelationship = 'unknown';
      const { container } = render(CallDetails, { props: { call, indexed, pinned: true } });
      expect(screen.getByText('Recorded output').nextElementSibling).toHaveTextContent('20');
      expect(screen.getByText('Recorded reasoning').nextElementSibling).toHaveTextContent('10');
      expect(container.querySelector('.essential-metrics')).not.toHaveTextContent('overlap');
      expect(screen.queryByText('Output', { exact: true })).toBeNull();
      expect(screen.getByText('Output accounting').nextElementSibling).toHaveTextContent(
        'Output/reasoning overlap not established',
      );
      expect(
        screen.getByText('Completion total (including reasoning)').nextElementSibling,
      ).toHaveTextContent('Unknown');
    },
  );

  it('distinguishes unrecorded counters from measured zero without inferring reasoning', () => {
    const indexed = indexTestAnalysis(testAnalysis());
    const call = indexed.analysis.modelCalls[0];
    call.usage.recordedOutput = null;
    call.usage.reasoning = null;
    const view = render(CallDetails, { props: { call, indexed, pinned: true } });
    expect(screen.getByText('Recorded output').nextElementSibling).toHaveTextContent(
      'Not recorded',
    );
    expect(screen.queryByText('Recorded reasoning')).toBeNull();
    view.unmount();
    call.usage.recordedOutput = 0;
    call.usage.reasoning = 0;
    render(CallDetails, { props: { call, indexed, pinned: true } });
    expect(screen.getByText('Recorded output').nextElementSibling).toHaveTextContent(/^0$/);
    expect(screen.getByText('Recorded reasoning').nextElementSibling).toHaveTextContent(/^0$/);
  });
  it('shows approximate response timing with an accessible qualification, not wall-clock dates or decode speed', () => {
    const indexed = indexTestAnalysis(testAnalysis());
    const call = indexed.analysis.modelCalls[0];
    call.timing = {
      startedAtMs: 1700000000000,
      recordedAtMs: 1700000002000,
      durationMs: 2000,
      effectiveOutputTokensPerSecond: 50,
      basis: 'pi-message-timestamps',
    };
    render(CallDetails, { props: { call, indexed, pinned: true } });
    expect(screen.getByText('Response time (approx.)')).toBeInTheDocument();
    expect(screen.getByText('2 s')).toHaveAccessibleDescription(/including waiting and retries/);
    expect(screen.getByText('50 tok\/s')).toHaveAccessibleDescription(
      /reported output, including reasoning, over that time/,
    );
    expect(screen.queryByText('1700000000000')).toBeNull();
  });

  it('shows turn timing and the pinned call’s position below the call metrics', async () => {
    const analysis = testAnalysis();
    analysis.turns = [
      {
        firstCall: 1,
        lastCall: 3,
        prompt: 'Run the tests',
        durationMs: 42_800,
        status: 'completed',
        combinedCalls: false,
      },
    ];
    const indexed = indexTestAnalysis(analysis);
    const view = render(CallDetails, {
      props: { call: indexed.analysis.modelCalls[1], indexed, pinned: true },
    });
    const turn = screen.getByRole('region', { name: 'Turn' });
    const pinned = screen.getByRole('heading', { name: 'Pinned call 2' });
    expect(pinned.compareDocumentPosition(turn) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(turn).toHaveTextContent('42.8 s');
    expect(turn).toHaveTextContent('Run the tests');
    const timingNote = screen.getByText(/including tool work/);
    expect(timingNote).not.toBeVisible();
    await fireEvent.click(screen.getByRole('button', { name: 'What turn elapsed time measures' }));
    expect(timingNote).toBeVisible();
    expect(turn).toHaveTextContent('Call 2 of 3 in this turn');
    expect(turn.querySelector('.marker')).toHaveStyle({ left: '50%' });
    await view.rerender({ call: indexed.analysis.modelCalls[0] });
    expect(turn.querySelector('.marker')).toHaveStyle({ left: '0%' });
    await view.rerender({ call: indexed.analysis.modelCalls[2] });
    expect(turn.querySelector('.marker')).toHaveStyle({ left: '100%' });
    await view.rerender({ call: indexed.analysis.modelCalls[3] });
    expect(screen.queryByRole('region', { name: 'Turn' })).toBeNull();
  });

  it.each([null, undefined])(
    'does not link a turn without a starting item (%s)',
    (promptItemId) => {
      const analysis = testAnalysis();
      analysis.session.source = 'opencode';
      analysis.turns = [
        {
          firstCall: 1,
          lastCall: 1,
          prompt: 'Next request',
          promptItemId,
          durationMs: null,
          status: 'completed',
          combinedCalls: false,
        },
      ];
      const indexed = indexTestAnalysis(analysis);
      render(CallDetails, {
        props: { call: indexed.analysis.modelCalls[0], indexed, pinned: true },
      });
      expect(screen.queryByTitle('Show the message that started this turn')).toBeNull();
      expect(screen.getByText('Next request', { selector: 'p' })).toBeVisible();
    },
  );

  it('shows the full typed prompt without the stored message preview', async () => {
    const analysis = testAnalysis();
    const item = analysis.contextItems[0];
    item.preview = { text: 'Added context\nStored message', kind: 'text', truncated: false };
    const prompt = `First line\n${'Long detail '.repeat(40)}\nLast line`;
    const turn = {
      firstCall: 1,
      lastCall: 1,
      prompt,
      promptIsTyped: true,
      promptItemId: item.id,
      durationMs: null,
      status: null,
      combinedCalls: false,
    };
    analysis.turns = [turn];
    const onSelectItem = vi.fn();
    render(TurnDetails, {
      props: { turn, callIndex: 1, indexed: indexTestAnalysis(analysis), onSelectItem },
    });
    const button = screen.getByRole('button', { name: 'Show starting message' });
    expect(button.querySelector('.collapsed')?.textContent).toBe(prompt);
    expect(screen.queryByText(/Added context|Stored message/)).not.toBeInTheDocument();
    await fireEvent.click(button);
    expect(onSelectItem).toHaveBeenCalledWith(item.id);
  });

  it('opens the starting message and shows its remaining preview', async () => {
    const analysis = testAnalysis();
    const item = analysis.contextItems[0];
    item.preview = {
      text: '[bb system]\n\nChild completed:\n\nWorktree: synthetic\nMore details',
      kind: 'text',
      truncated: false,
    };
    analysis.turns = [
      {
        firstCall: 1,
        lastCall: 1,
        prompt: '[bb system] Child completed:',
        promptItemId: item.id,
        durationMs: null,
        status: 'completed',
        combinedCalls: false,
      },
    ];
    const indexed = indexTestAnalysis(analysis);
    const selected: string[] = [];
    render(CallDetails, {
      props: {
        call: indexed.analysis.modelCalls[0],
        indexed,
        pinned: true,
        onSelectItem: (id) => selected.push(id),
      },
    });
    const button = screen.getByRole('button', { name: '[bb system] Child completed:' });
    expect(button).toHaveAccessibleDescription('Show the message that started this turn');
    expect(button).toHaveAttribute('title', 'Show the message that started this turn');
    await fireEvent.click(button);
    expect(selected).toEqual([item.id]);
    expect(screen.getByText(/Worktree: synthetic/)).toHaveClass('preview');
  });

  it.each([
    {
      name: 'long truncated line',
      prompt: 'x'.repeat(159) + '…',
      text: 'x'.repeat(160),
      remaining: '',
    },
    {
      name: 'preview shorter than prompt',
      prompt: 'x'.repeat(159) + '…',
      text: 'x'.repeat(155),
      remaining: '',
    },
    {
      name: 'tag-line prompt',
      prompt: '[tag] Starting message',
      text: '[tag]\n\nStarting message\nLater details',
      remaining: 'Later details',
    },
    {
      name: 'short multi-line prompt',
      prompt: 'First line',
      text: 'First line\nSecond line\nThird line',
      remaining: 'Second line\nThird line',
    },
  ])('does not repeat the prompt in the preview: $name', ({ prompt, text, remaining }) => {
    const analysis = testAnalysis();
    const item = analysis.contextItems[0];
    item.preview = { text, kind: 'text', truncated: true };
    analysis.turns = [
      {
        firstCall: 1,
        lastCall: 1,
        prompt,
        promptItemId: item.id,
        durationMs: null,
        status: 'completed',
        combinedCalls: false,
      },
    ];
    const indexed = indexTestAnalysis(analysis);
    render(CallDetails, { props: { call: indexed.analysis.modelCalls[0], indexed, pinned: true } });
    const preview = screen.getByRole('region', { name: 'Turn' }).querySelector('.preview');
    if (remaining) expect(preview?.textContent).toBe(remaining);
    else expect(preview).toBeNull();
    expect(screen.getByRole('button', { name: prompt })).toHaveAccessibleDescription(
      'Show the message that started this turn',
    );
  });

  it('labels a Claude Code turn as estimated when the analysis says so', async () => {
    const analysis = testAnalysis();
    analysis.session.source = 'claude-code';
    analysis.reconstruction = {
      status: 'partial',
      explanationCodes: ['missingHistoricalSystemPrompt'],
    };
    analysis.turns = [
      {
        firstCall: 1,
        lastCall: 1,
        prompt: 'Run the tests',
        durationMs: 2000,
        durationEstimated: true,
        status: 'completed',
        combinedCalls: false,
      },
    ];
    const indexed = indexTestAnalysis(analysis);
    render(CallDetails, { props: { call: indexed.analysis.modelCalls[0], indexed, pinned: true } });
    expect(screen.getByRole('region', { name: 'Turn' })).toHaveTextContent('About 2 s');
    await fireEvent.click(screen.getByRole('button', { name: 'What turn elapsed time measures' }));
    expect(screen.getByText(/Estimated from the user message/)).toBeVisible();
  });

  it('shows the last turn with no recorded end', async () => {
    const analysis = testAnalysis();
    analysis.turns = [
      {
        firstCall: 1,
        lastCall: 1,
        prompt: 'Run the tests',
        durationMs: 2000,
        durationEstimated: true,
        status: 'unfinished',
        combinedCalls: false,
      },
    ];
    const indexed = indexTestAnalysis(analysis);
    render(CallDetails, { props: { call: indexed.analysis.modelCalls[0], indexed, pinned: true } });
    const turn = screen.getByRole('region', { name: 'Turn' });
    for (const text of [
      'In progress or no end recorded',
      'Elapsed',
      '≥ 2 s',
      'Model calls',
      'Tool calls',
      'Call 1 of 1 so far in this turn',
    ]) {
      expect(turn).toHaveTextContent(text);
    }
    await fireEvent.click(screen.getByRole('button', { name: "About this turn's status" }));
    expect(screen.getByText(/The turn may still be running/)).toBeVisible();
    await fireEvent.click(screen.getByRole('button', { name: 'What turn elapsed time measures' }));
    expect(screen.getByText(/latest recorded entry in this turn/)).toBeVisible();
  });

  it('shows a recorded Claude Code turn duration without the estimate mark', async () => {
    const analysis = testAnalysis();
    analysis.session.source = 'claude-code';
    analysis.reconstruction = {
      status: 'partial',
      explanationCodes: ['missingHistoricalSystemPrompt'],
    };
    analysis.turns = [
      {
        firstCall: 1,
        lastCall: 1,
        prompt: 'Run the tests',
        durationMs: 2000,
        durationEstimated: false,
        status: null,
        combinedCalls: false,
      },
    ];
    const indexed = indexTestAnalysis(analysis);
    render(CallDetails, { props: { call: indexed.analysis.modelCalls[0], indexed, pinned: true } });
    expect(screen.getByRole('region', { name: 'Turn' })).not.toHaveTextContent('≈');
    await fireEvent.click(screen.getByRole('button', { name: 'What turn elapsed time measures' }));
    expect(screen.getByText(/Whole-turn time reported by the agent/)).toBeVisible();
  });

  // Analyses from Highwater 0.5.6 and earlier do not say whether a duration is estimated.
  it('does not guess the timing provenance for a legacy Pi turn', async () => {
    const analysis = testAnalysis();
    analysis.session.source = 'pi';
    analysis.turns = [
      {
        firstCall: 1,
        lastCall: 1,
        prompt: 'Run the tests',
        durationMs: 2000,
        status: 'completed',
        combinedCalls: false,
      },
    ];
    const indexed = indexTestAnalysis(analysis);
    render(CallDetails, { props: { call: indexed.analysis.modelCalls[0], indexed, pinned: true } });
    expect(screen.getByRole('region', { name: 'Turn' })).toHaveTextContent('2 s');
    expect(screen.getByRole('region', { name: 'Turn' })).not.toHaveTextContent('≈');
    await fireEvent.click(screen.getByRole('button', { name: 'What turn elapsed time measures' }));
    expect(screen.getByText('Whole-turn elapsed time, including tool work.')).toBeVisible();
  });

  it('shows a single call’s turn position without a bar', () => {
    const analysis = testAnalysis();
    analysis.turns = [
      {
        firstCall: 1,
        lastCall: 1,
        prompt: null,
        durationMs: null,
        status: null,
        combinedCalls: false,
      },
    ];
    const indexed = indexTestAnalysis(analysis);
    render(CallDetails, { props: { call: indexed.analysis.modelCalls[0], indexed, pinned: true } });
    const turn = screen.getByRole('region', { name: 'Turn' });
    expect(turn).toHaveTextContent('Call 1 of 1 in this turn');
    expect(turn.querySelector('.track')).toBeNull();
  });

  it('shows missing timing as unavailable instead of zero when the reader can supply it', () => {
    const indexed = indexTestAnalysis(testAnalysis());
    indexed.analysis.session.callTimingBasis = 'pi-message-timestamps';
    const { container } = render(CallDetails, {
      props: { call: indexed.analysis.modelCalls[0], indexed, pinned: true },
    });
    const label = screen.getByText('Response time (approx.)');
    expect(label.nextElementSibling).toHaveTextContent('Unavailable');
    expect(
      screen.getByText('Effective output rate').closest('.essential-metrics'),
    ).toBeInTheDocument();
    expect(screen.getByText('Effective output rate').nextElementSibling).toHaveTextContent(
      'Unavailable',
    );
    expect(container.querySelector('.essential-metrics')).not.toHaveTextContent('0 tok/s');
  });

  it('shows one neutral timing row when a legacy response has no timing facts', () => {
    const indexed = indexTestAnalysis(testAnalysis());
    indexed.analysis.session.source = 'vscode-copilot';
    const call = indexed.analysis.modelCalls[0];
    render(CallDetails, { props: { call, indexed, pinned: true } });
    expect(screen.getByText('Timing').nextElementSibling).toHaveTextContent('Not recorded');
    expect(screen.queryByText('Response time (approx.)')).toBeNull();
  });

  it('labels a missing VS Code Copilot trace without assuming it expired', () => {
    const indexed = indexTestAnalysis(testAnalysis());
    indexed.analysis.session.callTimingBasis = 'vscode-copilot-trace-spans';
    const call = indexed.analysis.modelCalls[0];
    const view = render(CallDetails, { props: { call, indexed, pinned: true } });
    const timing = screen.getByText('Timing').nextElementSibling;
    expect(timing).toHaveTextContent('Trace unavailable');
    expect(timing).not.toHaveTextContent(/expired|gone/i);
    view.unmount();

    call.timing = {
      startedAtMs: 1000,
      recordedAtMs: 3000,
      durationMs: 2000,
      effectiveOutputTokensPerSecond: 50,
      basis: 'vscode-copilot-trace-spans',
    };
    render(CallDetails, { props: { call, indexed, pinned: true } });
    expect(screen.queryByText('Trace unavailable')).toBeNull();
    expect(screen.getByText('50 tok/s')).toBeInTheDocument();
  });

  it('renders tool metadata as noninteractive text with an explicit failure label', () => {
    const indexed = indexTestAnalysis(testAnalysis());
    const call = indexed.analysis.modelCalls[0];
    call.toolCallsAfter[0].failed = true;
    const { container } = render(CallDetails, { props: { call, indexed, pinned: true } });
    const chip = container.querySelector('.tool-chip');
    expect(chip?.tagName).toBe('SPAN');
    expect(chip).toHaveTextContent('bash');
    expect(chip).toHaveTextContent('failed');
    expect(chip).not.toHaveAttribute('tabindex');
    expect(chip).not.toHaveAttribute('role');
    expect(container.querySelector('.tool-chip button')).toBeNull();
  });

  it('uses plain headings inside a single Context changes disclosure', () => {
    const { container } = renderCall(['a'], ['gap']);
    const changes = container.querySelector('.change-lists')!;
    expect(changes.closest('details')).not.toBeNull();
    expect(changes.querySelectorAll('details, summary')).toHaveLength(0);
    expect(changes.querySelectorAll('h4')).toHaveLength(2);
    expect(changes.querySelectorAll('ul[role="list"]')).toHaveLength(2);
    expect(changes.querySelector('h4')).toHaveTextContent('Added items (1)');
    expect(changes.querySelectorAll('h4')[1]).toHaveTextContent('Dropped items (1)');
  });

  it('preserves context order even when a later item has a larger estimate', () => {
    const { container } = renderCall(['retained', 'a'], []);
    expect(
      [...container.querySelectorAll('.change-lists button')].map((button) =>
        button.getAttribute('aria-label'),
      ),
    ).toEqual(['Select added item retained tail', 'Select added item bash: npm test']);
  });

  it('uses the preceding call profile for dropped groups, including nonconsecutive call indices', () => {
    const indexed = indexTestAnalysis(testAnalysis());
    const previous = indexed.analysis.modelCalls[1];
    previous.index = 17;
    previous.tokenizationProfileId = 'previous-profile';
    previous.tokenAnalysis.calculatedVisibleTokens = 100;
    const call = indexed.analysis.modelCalls[2];
    call.index = 31;
    indexed.itemById.get('a')!.tokenEstimates.push({
      ...indexed.itemById.get('a')!.tokenEstimates[0],
      profileId: 'previous-profile',
      tokens: 40,
    });
    render(CallDetails, { props: { call, indexed, pinned: true } });
    expect(
      screen.getByRole('button', { name: 'Select dropped item bash: npm test' }),
    ).toHaveAccessibleDescription(
      'Estimated 40 tokens; 100% of estimated dropped tokens (call 17)',
    );
    expect(
      screen.getByText('Share of estimated dropped tokens · previous call 17'),
    ).toBeInTheDocument();
  });

  it('omits the dropped-items group when nothing was dropped', () => {
    const { container } = renderCall(['a'], []);

    expect(screen.getByText('Added items (1)')).toBeInTheDocument();
    expect(screen.queryByText('Dropped items (0)')).not.toBeInTheDocument();
    expect(container.querySelector('.change-lists')).toHaveClass('single');
  });

  it('omits the added-items group when nothing was added', () => {
    const { container } = renderCall([], ['gap']);

    expect(screen.queryByText('Added items (0)')).not.toBeInTheDocument();
    expect(screen.getByText('Dropped items (1)')).toBeInTheDocument();
    expect(container.querySelector('.change-lists')).toHaveClass('single');
  });

  it('does not present Pi-dropped cache writes as a measured zero', () => {
    const analysis = testAnalysis();
    const call = analysis.modelCalls[0];
    call.provider = 'openai';
    call.api = 'openai-responses';
    call.usage = { ...call.usage, input: 5, cacheRead: 5, cacheWrite: 0 };
    call.economics = {
      policyId: 'openai-responses-cache-read-v1',
      usageCompleteness: 'complete',
      costCompleteness: 'partial',
      cacheWriteStatus: 'notRetainedByPi',
      promptTokens: 10,
      cacheReadRatio: 0.5,
      cacheWriteRatio: null,
      freshRatio: null,
      piPromptCost: null,
      cacheRatioDiscontinuity: null,
      explanationCodes: ['cacheWriteNotRetainedByPi'],
    };
    analysis.session.source = 'pi';
    analysis.economics.supportedPolicyIds = ['openai-responses-cache-read-v1'];
    analysis.economics.usageCompleteness = {
      complete: 1,
      partial: 0,
      missing: 0,
      unsupported: 3,
    };
    analysis.economics.costCompleteness = {
      complete: 0,
      partial: 1,
      missing: 0,
      unsupported: 3,
    };
    analysis.economics.cacheReadEligibleCalls = 1;
    analysis.economics.cacheReadPromptTokens = 10;
    analysis.economics.cacheReadTokens = 5;
    analysis.economics.cacheReadRatio = 0.5;
    const indexed = indexTestAnalysis(analysis);
    const { container } = render(CallDetails, {
      props: { call: indexed.analysis.modelCalls[0], indexed, pinned: true },
    });

    expect(container).toHaveTextContent('Non-cache-read input (may include writes)');
    expect(container).toHaveTextContent('Not retained by Pi');
    expect(container).toHaveTextContent('Unavailable; writes may be included in non-read input');
    expect(container).not.toHaveTextContent('Cache write 0');
  });

  function measuredCalls() {
    const indexed = indexTestAnalysis(testAnalysis());
    for (const call of indexed.analysis.modelCalls) {
      call.usage.cacheRead = 500;
      Object.assign(call.economics, {
        policyId: 'anthropic-messages-cache-v1',
        usageCompleteness: 'complete',
        cacheReadMeasured: true,
        promptTokens: 1000,
        cacheReadRatio: 0.5,
      });
    }
    return indexed;
  }

  it.each([
    [0, '0%', '0'],
    [1, '<0.1%', '1'],
    [76640, '95.8%', '76.6K'],
    [79999, '>99.9%', '80K'],
    [80000, '100.0%', '80K'],
  ] as const)('shows %i reads on the first call without a comparison', (reads, percent, count) => {
    const indexed = measuredCalls();
    const call = indexed.analysis.modelCalls[0];
    call.usage.cacheRead = reads;
    call.usage.input = 80000 - reads;
    call.economics.freshRatio = call.usage.input / 80000;
    call.economics.promptTokens = 80000;
    call.economics.cacheReadRatio = reads / 80000;
    const { container } = render(CallDetails, { props: { call, indexed } });
    const row = container.querySelector('.cache-share')!;
    expect(row).toHaveTextContent(`Cache-read share ${percent} ${count} / 80K`);
    expect(row).toHaveTextContent('out of 80,000 prompt tokens');
    expect(breakdownValue('Cache read')).toBe(`${count} (${percent})`);
    if (reads === 79999) expect(breakdownValue('Fresh input')).toBe('1 (<0.1%)');
    if (reads === 80000) expect(breakdownValue('Fresh input')).toBe('0 (0%)');
    expect(row.querySelector('button')).toBeNull();
  });

  it.each(['pi', 'claude-code', 'codex', 'copilot', 'vscode-copilot'])(
    'handles legacy zero reads from %s',
    (source) => {
      const { call, indexed } = changedShare();
      indexed.analysis.session.source = source;
      delete call.economics.cacheReadMeasured;
      delete indexed.analysis.modelCalls[0].economics.cacheReadMeasured;
      call.usage.cacheRead = 0;
      call.economics.cacheReadRatio = 0;
      call.economics.cacheRatioDiscontinuity.currentRatio = 0;
      const { container } = render(CallDetails, { props: { call, indexed } });
      const known = source === 'pi' || source === 'claude-code';
      expect(container.querySelector('.cache-share')).toHaveTextContent(
        known ? 'No cache reads' : 'Unknown',
      );
      expect(!!container.querySelector('.ratio-discontinuity')).toBe(known);
      expect(
        screen.getByText('Cache read', { selector: 'dt' }).nextElementSibling?.textContent?.trim(),
      ).toBe(known ? '0 (0%)' : 'Unknown');
    },
  );

  function breakdownValue(label: string) {
    return screen.getByText(label, { selector: 'dt' }).nextElementSibling?.textContent?.trim();
  }

  it.each(['legacy', 'unmeasured', 'measured'])(
    'shows only known input buckets for %s Copilot zero reads',
    (kind) => {
      const indexed = measuredCalls();
      indexed.analysis.session.source = 'copilot';
      const call = indexed.analysis.modelCalls[0];
      call.reportedPromptTokens = 1000;
      Object.assign(call.usage, { input: 800, cacheRead: 0, cacheWrite: 200 });
      Object.assign(call.economics, {
        policyId: 'github-copilot-responses-cache-v1',
        cacheReadRatio: 0,
        cacheWriteStatus: 'reported',
        cacheWriteRatio: 0.2,
        freshRatio: 0.8,
      });
      if (kind === 'legacy') delete call.economics.cacheReadMeasured;
      else call.economics.cacheReadMeasured = kind === 'measured';
      const { container } = render(CallDetails, { props: { call, indexed } });
      const known = kind === 'measured';
      expect(container.querySelector('.essential-metrics')).toHaveTextContent('1K');
      expect(breakdownValue('Cache read')).toBe(known ? '0 (0%)' : 'Unknown');
      expect(breakdownValue('Fresh input')).toBe(known ? '800 (80%)' : 'Unknown');
      expect(breakdownValue('Cache write')).toBe('200 (20%)');
    },
  );

  it.each(['legacy', 'unmeasured', 'measured'])(
    'handles %s Codex zero reads without a ratio',
    (kind) => {
      const indexed = measuredCalls();
      indexed.analysis.session.source = 'codex';
      const call = indexed.analysis.modelCalls[0];
      Object.assign(call.usage, { input: 750, cacheRead: 0 });
      Object.assign(call.economics, {
        policyId: 'openai-responses-cache-read-v1',
        usageCompleteness: 'partial',
        cacheReadRatio: null,
        freshRatio: null,
        promptTokens: null,
      });
      if (kind === 'legacy') delete call.economics.cacheReadMeasured;
      else call.economics.cacheReadMeasured = kind === 'measured';
      const { container } = render(CallDetails, { props: { call, indexed } });
      const measured = kind === 'measured';
      expect(container.querySelector('.cache-share')).toHaveTextContent('Cache-read share Unknown');
      expect(breakdownValue('Cache read')).toBe(
        `${measured ? '0' : 'Unknown'} (Provider usage incomplete)`,
      );
      expect(breakdownValue('Non-cache-read input (may include writes)')).toBe(
        `${measured ? '750' : 'Unknown'} (Fresh / uncached share: Unavailable; writes may be included in non-read input)`,
      );
    },
  );

  it.each(['partial', 'empty'])('keeps recorded buckets when the prompt is %s', (kind) => {
    const indexed = measuredCalls();
    const call = indexed.analysis.modelCalls[0];
    const empty = kind === 'empty';
    Object.assign(call.usage, {
      input: empty ? 0 : 200,
      cacheRead: empty ? 0 : 500,
      cacheWrite: 0,
    });
    Object.assign(call.economics, {
      usageCompleteness: empty ? 'complete' : 'partial',
      promptTokens: empty ? 0 : null,
      cacheWriteStatus: 'reported',
      cacheReadRatio: null,
      cacheWriteRatio: null,
      freshRatio: null,
    });
    render(CallDetails, { props: { call, indexed } });
    const reason = empty ? 'No prompt tokens' : 'Provider usage incomplete';
    expect(breakdownValue('Cache read')).toBe(`${empty ? 0 : 500} (${reason})`);
    expect(breakdownValue('Fresh input')).toBe(`${empty ? 0 : 200} (${reason})`);
    expect(breakdownValue('Cache write')).toBe(`0 (${reason})`);
  });

  it('keeps positive recorded reads when inconsistent totals rule out a share', () => {
    const { call, indexed } = changedShare();
    indexed.analysis.session.source = 'codex';
    call.usage.cacheRead = 50;
    call.economics.cacheReadMeasured = false;
    call.economics.cacheReadRatio = 0.05;
    call.economics.cacheRatioDiscontinuity.currentRatio = 0.05;
    const { container } = render(CallDetails, { props: { call, indexed } });
    expect(container.querySelector('.cache-share')).toHaveTextContent('Cache-read share Unknown');
    expect(breakdownValue('Cache read')).toBe('50 (Unknown)');
    expect(container.querySelector('.ratio-discontinuity')).toBeNull();
  });

  it('keeps positive legacy counters and comparisons, including tiny shares', () => {
    const { call, indexed } = changedShare();
    indexed.analysis.session.source = 'codex';
    const previous = indexed.analysis.modelCalls[0];
    delete previous.economics.cacheReadMeasured;
    delete call.economics.cacheReadMeasured;
    call.usage.cacheRead = 1;
    call.economics.promptTokens = 80000;
    call.economics.cacheReadRatio = 1 / 80000;
    Object.assign(call.economics.cacheRatioDiscontinuity, {
      currentRatio: 1 / 80000,
      currentPromptTokens: 80000,
    });
    const { container, unmount } = render(CallDetails, { props: { call, indexed } });
    expect(container.querySelector('.cache-share')).toHaveTextContent('50.0% → <0.1%');
    expect(container.querySelector('.ratio-discontinuity')).toHaveTextContent(
      'from 50.0% on call 1 to <0.1% on call 2',
    );
    unmount();
    const prior = render(CallDetails, { props: { call: previous, indexed } });
    expect(prior.container.querySelector('.cache-share')).toHaveTextContent('50.0% 500 / 1K');
    expect(screen.getByText('Cache read', { selector: 'dt' }).nextElementSibling).toHaveTextContent(
      '500',
    );
  });

  it.each(['absent counter', 'missing', 'partial', 'unsupported', 'empty', 'placeholder'])(
    'shows Unknown for %s evidence',
    (kind) => {
      const indexed = measuredCalls();
      const call = indexed.analysis.modelCalls[0];
      if (kind === 'absent counter') call.usage.cacheRead = null;
      if (kind === 'missing') call.economics.cacheReadMeasured = false;
      if (kind === 'partial') call.economics.usageCompleteness = 'partial';
      if (kind === 'unsupported') call.economics.policyId = null;
      if (kind === 'empty') call.economics.promptTokens = 0;
      if (kind === 'placeholder')
        call.usage.placeholder = {
          reason: 'failedAttempt',
          input: 0,
          output: 0,
          cacheRead: 0,
          cacheWrite: 0,
          cacheWrite1h: null,
          reasoning: null,
          totalTokens: 0,
          cost: null,
        };
      const { container } = render(CallDetails, { props: { call, indexed } });
      expect(container.querySelector('.cache-share')).toHaveTextContent(
        /^Cache-read share Unknown$/,
      );
      if (kind === 'placeholder') {
        expect(breakdownValue('Cache read (raw placeholder)')).toBe('0');
        expect(breakdownValue('Cache write (raw placeholder)')).toBe('0');
        expect(breakdownValue('Input (raw placeholder)')).toBe('0');
      }
    },
  );

  function changedShare() {
    const indexed = measuredCalls();
    const call = {
      ...indexed.analysis.modelCalls[1],
      economics: {
        ...indexed.analysis.modelCalls[1].economics,
        cacheRatioDiscontinuity: {
          previousCallIndex: 1,
          direction: 'drop' as const,
          previousRatio: 0.5,
          currentRatio: 0.25,
          delta: 0.25,
          magnitude: 'notable' as const,
          method: 'adjacent-cache-read-share-v1' as const,
          previousPromptTokens: 1000,
          currentPromptTokens: 1000,
          compactionBefore: null,
        },
      },
    };
    call.usage.cacheRead = 250;
    call.economics.cacheReadRatio = 0.25;
    return { call, indexed };
  }

  it.each(['rise', 'unmeasured previous', 'unmeasured current'])('does not warn for %s', (kind) => {
    const { call, indexed } = changedShare();
    if (kind === 'rise') {
      Object.assign(call.economics.cacheRatioDiscontinuity, {
        direction: 'rise',
        currentRatio: 0.75,
      });
      call.economics.cacheReadRatio = 0.75;
      call.usage.cacheRead = 750;
    } else if (kind === 'unmeasured previous')
      indexed.analysis.modelCalls[0].economics.cacheReadMeasured = false;
    else call.economics.cacheReadMeasured = false;
    const { container } = render(CallDetails, { props: { call, indexed } });
    expect(container.querySelector('.cache-share.drop')).toBeNull();
    expect(container.querySelector('.cache-share')).toHaveTextContent(
      kind === 'rise' ? '75.0%' : kind === 'unmeasured previous' ? '25.0%' : 'Unknown',
    );
  });

  it('explains cache-share changes and links to the prior call', async () => {
    const { call, indexed } = changedShare();
    const onPinCall = vi.fn<(index: number) => void>();
    const { container } = render(CallDetails, {
      props: { call, indexed, pinned: true, onPinCall },
    });

    const row = container.querySelector('.cache-share')!;
    expect(row).toHaveTextContent('Cache-read share fell From 50.0% to 25.0%');
    expect(row).toHaveTextContent('50.0% → 25.0% Compared with call 1');
    await fireEvent.click(row.querySelector('button')!);
    expect(onPinCall).toHaveBeenCalledWith(1);
    expect(screen.getByText('Usage, cache and cost').closest('details')).not.toHaveAttribute(
      'open',
    );
    expect(container).toHaveTextContent(
      'Cache-read share dropped from 50.0% on call 1 to 25.0% on call 2',
    );
    await fireEvent.click(screen.getByRole('button', { name: 'Inspect previous call 1' }));
    expect(onPinCall).toHaveBeenCalledWith(1);
  });

  it('omits the change-list area when both sets are empty', () => {
    const { container } = renderCall([], []);

    expect(screen.queryByText('Added items (0)')).not.toBeInTheDocument();
    expect(screen.queryByText('Dropped items (0)')).not.toBeInTheDocument();
    expect(container.querySelector('.change-lists')).not.toBeInTheDocument();
  });
});

describe('CallDetails cost', () => {
  function renderCost(cost: ModelCall['costAssessment'], source = 'opencode') {
    const analysis = testAnalysis();
    analysis.session.source = source;
    if (source === 'opencode') {
      analysis.reconstruction = {
        status: 'partial',
        explanationCodes: ['missingHistoricalSystemPrompt'],
      };
    }
    const indexed = indexTestAnalysis(analysis);
    const call = indexed.analysis.modelCalls[1];
    call.costAssessment = cost;
    render(CallDetails, { props: { call, indexed, pinned: true } });
    const value = screen.getByText('Cost').nextElementSibling!.cloneNode(true) as HTMLElement;
    value.querySelector('.info')?.remove();
    return value;
  }

  it('opens the cost explanation beside the cost and closes it with Escape', async () => {
    renderCost(costAssessmentOf('recorded', 0.25), 'pi');
    const trigger = screen.getByRole('button', { name: 'How this cost is worked out' });
    const explanation = document.querySelector('.cost-explanation')!.parentElement!;
    expect(screen.getByText('Cost').nextElementSibling).toContainElement(trigger);
    expect(explanation).not.toBeVisible();
    await fireEvent.click(trigger);
    await tick();
    expect(explanation.getAttribute('style')).toMatch(/left:\s*\d+px;\s*top:\s*\d+px/);
    expect(explanation).toBeVisible();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(explanation).not.toBeVisible();
    expect(trigger).toHaveFocus();
  });

  it('labels a subscription cost range and explains the rate, the inference and the recorded zero', () => {
    const value = renderCost({
      kind: 'apiEquivalent',
      amount: 0.084,
      amountHigh: 0.09,
      recordedByHarness: 0,
      billingMode: 'subscription',
      classificationRule: 'opencodeZeroWithListedPrice',
      rate: {
        provider: 'openai',
        model: 'gpt-5.6-sol',
        labEquivalent: true,
        validFrom: '2026-08-21T00:00:00Z',
        startBasis: 'documented',
        source: 'https://openai.com/index/gpt-5-6/',
      },
    });
    expect(value).toHaveTextContent(/\D*0\.084–\D*0\.090?\s*Covered by a subscription/);
    const explanation = document.querySelector('.cost-explanation')!;
    expect(explanation).toHaveTextContent('Treated as a subscription');
    expect(explanation).toHaveTextContent('what the call would have cost at the API rate');
    expect(explanation).toHaveTextContent('reasoning tokens');
    expect(explanation).toHaveTextContent(
      'openai API rate for gpt-5.6-sol, from 21 Aug 2026 (date from the provider)',
    );
    expect(explanation).toHaveTextContent(/Recorded by OpenCode: \D*0\.00?$/);
  });

  it('shows a recorded cost without an estimate rate', () => {
    const value = renderCost(costAssessmentOf('recorded', 0.25), 'pi');
    expect(value).toHaveTextContent(/^\D*0\.25\s*Recorded$/);
    const explanation = document.querySelector('.cost-explanation')!;
    expect(explanation).toHaveTextContent('this is the cost Pi recorded');
    expect(explanation).not.toHaveTextContent('Rate:');
  });

  it('says why a cost is unknown', () => {
    const value = renderCost({
      ...costAssessmentOf('unknown', null),
      classificationRule: 'missingTime',
    });
    expect(value).toHaveTextContent(/^Unknown\s*Unknown$/);
    expect(document.querySelector('.cost-explanation')).toHaveTextContent(
      'no time to choose a price by',
    );
  });
});

describe('CallDetails recorded costs', () => {
  it.each([
    ['pi', true, true, 'Total cost recorded by Pi'],
    ['opencode', false, false, 'Reported cost total'],
    ['claude-code', false, false, null],
    ['codex', false, false, null],
    ['copilot', true, false, 'Total cost recorded by Copilot app and CLI'],
    ['vscode-copilot', false, false, null],
  ] as const)(
    'shows the recorded cost fields for %s',
    (source, components, audited, totalLabel) => {
      const analysis = testAnalysis();
      analysis.session.source = source;
      analysis.session.recordsCostComponents = components;
      analysis.economics.costBasis = source === 'pi' ? 'piModelRates' : 'unknown';
      analysis.modelCalls[0].cost = components
        ? { input: 0.12, output: 0.24, cacheRead: 0.03, cacheWrite: 0.06, total: 0.45 }
        : { input: null, output: null, cacheRead: null, cacheWrite: null, total: 0.45 };
      const indexed = indexTestAnalysis(analysis);
      render(CallDetails, {
        props: { call: indexed.analysis.modelCalls[0], indexed, pinned: true },
      });

      for (const [label, value] of [
        [/^(Pi-rate|Reported) input cost$/, '0.12'],
        [/^(Pi-rate|Reported) output cost$/, '0.24'],
        [/^(Pi-rate|Reported) cache-read cost$/, '0.03'],
        [/^(Pi-rate|Reported) cache-write cost$/, '0.06'],
      ] as const) {
        const term = screen.queryByText(label);
        if (components) expect(term?.nextElementSibling).toHaveTextContent(value);
        else expect(term).toBeNull();
      }
      if (totalLabel)
        expect(screen.getByText(totalLabel).nextElementSibling).toHaveTextContent('0.45');
      else expect(screen.queryByText(/cost total$/)).toBeNull();
      expect(Boolean(screen.queryByText(/component completeness/))).toBe(audited);
      expect(Boolean(screen.queryByText(/Input cost recorded by Pi/))).toBe(audited);
    },
  );
});

describe('CallDetails for VS Code Copilot', () => {
  it('notes a retried call and leaves out cost components Copilot does not record', () => {
    const analysis = testAnalysis();
    analysis.session.recordsCostComponents = false;
    analysis.modelCalls[0].retried = true;
    const indexed = indexTestAnalysis(analysis);
    render(CallDetails, { props: { call: indexed.analysis.modelCalls[0], indexed, pinned: true } });
    expect(
      screen.getByText('VS Code Copilot Chat recorded this call as a retry after an error.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/component completeness/)).toBeNull();
  });
});
