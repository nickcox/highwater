import { describe, expect, it } from 'vitest';
import { collectThreadIds, formatThreadMentions, threadMentionTexts } from './thread-mentions';
import { testAnalysis } from './context-river/test-data';

describe('thread mentions', () => {
  it('collects only labels, previews and turn prompts, not identifiers or metadata', () => {
    const analysis = testAnalysis();
    const item = analysis.contextItems[0];
    item.label = '@thread:thr_label';
    item.preview = {
      kind: 'text',
      text: '@thread:thr_preview',
      expandedText: '@thread:thr_expanded',
      truncated: true,
    };
    item.sourceRecordId = '@thread:thr_source';
    item.sourceToolCallId = '@thread:thr_source_tool';
    item.metadata.note = '@thread:thr_metadata';
    analysis.modelCalls[0].toolCallsAfter[0].id = '@thread:thr_tool';
    analysis.modelCalls[0].sourceRecordId = '@thread:thr_call_source';
    analysis.turns = [
      {
        firstCall: 1,
        lastCall: 1,
        prompt: '@thread:thr_prompt',
        durationMs: null,
        status: 'completed',
        combinedCalls: false,
      },
    ];
    expect(collectThreadIds(threadMentionTexts(analysis))).toEqual([
      'thr_label',
      'thr_preview',
      'thr_expanded',
      'thr_prompt',
    ]);
  });
  it('formats only complete, resolved mentions', () => {
    const labels = { thr_ab: 'Worker' };
    expect(formatThreadMentions('@thread:thr_ab completed:', labels)).toBe('“Worker” completed:');
    expect(formatThreadMentions('@thread:thr_unknown', labels)).toBe('@thread:thr_unknown');
    expect(formatThreadMentions('@thread:thr_ab…', labels)).toBe('@thread:thr_ab…');
    expect(formatThreadMentions('plain text', labels)).toBe('plain text');
    expect(formatThreadMentions('@thread:thr_ab @thread:thr_ab', labels)).toBe('“Worker” “Worker”');
    expect(collectThreadIds(['@thread:thr_ab', '@thread:thr_ab…'])).toEqual(['thr_ab']);
  });
});
