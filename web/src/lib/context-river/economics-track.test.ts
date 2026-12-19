import { describe, expect, it } from 'vitest';
import copilotExport from '../../../../fixtures/analysis/copilot-economics.json';
import { costAssessmentOf, testAnalysis } from './test-data';
import { projectCachePresentation, projectCacheTrack, projectCostTrack } from './economics-track';
import type { SessionAnalysis, WireSessionAnalysis } from '../types';
import { indexAnalysis } from '../analysis';

function cacheCall(
  analysis: SessionAnalysis,
  index: number,
  policyId: string,
  input: number,
  cacheRead: number,
  cacheWrite: number | null,
  promptTokens: number,
): void {
  const call = analysis.modelCalls[index - 1];
  call.economics = {
    policyId,
    usageCompleteness:
      cacheWrite === null && policyId === 'anthropic-messages-cache-v1' ? 'partial' : 'complete',
    costCompleteness: 'missing',
    cacheWriteStatus:
      policyId === 'anthropic-messages-cache-v1'
        ? 'reported'
        : policyId === 'openai-completions-cache-v1'
          ? 'notReported'
          : 'notRetainedByPi',
    promptTokens:
      cacheWrite === null && policyId === 'anthropic-messages-cache-v1' ? null : promptTokens,
    cacheReadRatio: promptTokens > 0 ? cacheRead / promptTokens : null,
    cacheWriteRatio:
      policyId === 'anthropic-messages-cache-v1' && promptTokens > 0 && cacheWrite !== null
        ? cacheWrite / promptTokens
        : null,
    freshRatio:
      policyId !== 'openai-responses-cache-read-v1' && promptTokens > 0
        ? input / promptTokens
        : null,
    piPromptCost: null,
    cacheRatioDiscontinuity: null,
    explanationCodes: [],
  };
  call.usage = { ...call.usage, input, cacheRead, cacheWrite };
}

describe('economics track projections', () => {
  const sources = ['pi', 'claude-code', 'codex', 'copilot'];
  function positivePrompts(source: string) {
    const analysis = testAnalysis();
    analysis.session.source = source;
    const policy = 'openai-responses-cache-read-v1';
    cacheCall(analysis, 1, policy, 100, 0, null, 100);
    cacheCall(analysis, 2, policy, 10, 90, null, 100);
    return analysis;
  }

  it.each(sources)('requires evidence for legacy zeros from %s', (source) => {
    const analysis = positivePrompts(source);
    const known = source === 'pi' || source === 'claude-code';
    expect(
      projectCacheTrack(analysis)
        .points.slice(0, 2)
        .map((p) => p.status),
    ).toEqual([known ? 'complete' : 'partial', 'complete']);
  });

  it.each(sources)('uses explicit measurement flags for positive prompts from %s', (source) => {
    const analysis = positivePrompts(source);
    analysis.modelCalls[0].economics.cacheReadMeasured = false;
    analysis.modelCalls[1].economics.cacheReadMeasured = false;
    const track = projectCacheTrack(analysis);
    expect(track.points[0]).toMatchObject({
      status: 'partial',
      segments: [],
      shareSegments: [],
      shareStatus: 'unavailable',
    });
    expect(track.presentation).toEqual(projectCachePresentation(analysis));
    for (const category of track.presentation.categories) {
      expect(category).toMatchObject({
        availability: 'partial',
        completeCalls: 0,
        applicableCalls: 2,
      });
    }
    analysis.modelCalls[0].economics.cacheReadMeasured = true;
    expect(projectCacheTrack(analysis).points[0].shareSegments[0].percentage).toBe(0);
  });

  it('requires both adjacent measurements for drops and rises', () => {
    const analysis = testAnalysis();
    for (const [i, reads] of [90, 0, 90, 0].entries()) {
      cacheCall(analysis, i + 1, 'openai-completions-cache-v1', 100 - reads, reads, null, 100);
      const economics = analysis.modelCalls[i].economics;
      economics.cacheReadMeasured = i !== 1;
      if (i)
        economics.cacheRatioDiscontinuity = {
          previousCallIndex: i,
          direction: reads ? 'rise' : 'drop',
          previousRatio: reads ? 0 : 0.9,
          currentRatio: reads / 100,
          delta: 0.9,
          magnitude: 'large',
          method: 'adjacent-cache-read-share-v1',
          previousPromptTokens: 100,
          currentPromptTokens: 100,
          compactionBefore: null,
        };
    }
    const directions = () =>
      projectCacheTrack(analysis).points.map((p) => p.discontinuity?.direction);
    expect(directions()).toEqual([undefined, undefined, undefined, 'drop']);
    analysis.modelCalls[1].economics.cacheReadMeasured = true;
    expect(directions()).toEqual([undefined, 'drop', 'rise', 'drop']);
  });
  it('projects audited Copilot buckets and distinguishes zero, partial and missing calls', () => {
    const track = projectCacheTrack(indexAnalysis(copilotExport as WireSessionAnalysis).analysis);
    expect(track.points[1].status).toBe('complete');
    expect(track.points[1].segments.map((s) => [s.kind, s.value])).toEqual([
      ['cacheRead', 0],
      ['cacheWrite', 55482],
      ['fresh', 3],
    ]);
    expect(track.points[2].segments.map((s) => [s.kind, s.value])).toEqual([
      ['cacheRead', 55482],
      ['cacheWrite', 408],
      ['fresh', 3],
    ]);
    expect(track.points[3].segments.map((s) => [s.kind, s.value])).toEqual([
      ['cacheRead', 0],
      ['cacheWrite', 0],
      ['fresh', 0],
    ]);
    expect(track.points.slice(3).map((p) => p.status)).toEqual([
      'zero',
      'partial',
      'missing',
      'unsupported',
    ]);
  });
  it('projects only complete audited cache buckets and preserves explicit zero', () => {
    const analysis = testAnalysis();
    cacheCall(analysis, 1, 'anthropic-messages-cache-v1', 10, 20, 30, 60);
    cacheCall(analysis, 2, 'anthropic-messages-cache-v1', 0, 0, 0, 0);
    cacheCall(analysis, 3, 'openai-responses-cache-read-v1', 900, 100, 0, 1000);
    cacheCall(analysis, 4, 'anthropic-messages-cache-v1', 10, 0, null, 10);
    analysis.modelCalls.push({
      ...analysis.modelCalls[3],
      index: 5,
      economics: {
        ...analysis.modelCalls[3].economics,
        policyId: null,
        usageCompleteness: 'unsupported',
      },
    });

    const projection = projectCacheTrack(analysis);
    expect(projection.maximum).toBe(1000);
    expect(projection.points[0]).toMatchObject({ status: 'complete', promptTokens: 60 });
    expect(projection.points[0].segments.map(({ kind, value }) => [kind, value])).toEqual([
      ['cacheRead', 20],
      ['cacheWrite', 30],
      ['fresh', 10],
    ]);
    expect(projection.points[1]).toMatchObject({ status: 'zero', promptTokens: 0 });
    expect(projection.points[2].segments.map(({ kind, value }) => [kind, value])).toEqual([
      ['cacheRead', 100],
      ['nonRead', 900],
    ]);
    expect(projection.points[2].note).toContain('may include cache writes');
    expect(projection.points[3]).toMatchObject({ status: 'partial', segments: [] });
    expect(projection.points[4]).toMatchObject({ status: 'unsupported', segments: [] });
  });

  it('labels the audited Chat Completions input as uncached without inventing writes', () => {
    const analysis = testAnalysis();
    cacheCall(analysis, 1, 'openai-completions-cache-v1', 900, 100, 0, 1000);

    const point = projectCacheTrack(analysis).points[0];
    expect(point.segments.map(({ kind, label, value }) => [kind, label, value])).toEqual([
      ['cacheRead', 'Cache read', 100],
      ['uncached', 'Uncached input', 900],
    ]);
    expect(point.note).toContain('does not report a separate cache-write bucket');
  });

  it('exposes policy-aware categories and weighted per-call shares without inventing splits', () => {
    const analysis = testAnalysis();
    cacheCall(analysis, 1, 'anthropic-messages-cache-v1', 10, 20, 30, 60);
    cacheCall(analysis, 2, 'openai-completions-cache-v1', 90, 10, 0, 100);
    cacheCall(analysis, 3, 'openai-responses-cache-read-v1', 90, 10, 0, 100);

    const projection = projectCacheTrack(analysis);
    expect(projection.points[0].shareStatus).toBe('complete');
    expect(
      projection.points[0].shareSegments.reduce((sum, segment) => sum + segment.percentage, 0),
    ).toBeCloseTo(100);
    expect(projection.presentation.mixedPolicy).toBe(true);
    expect(projection.presentation.categories.map((category) => category.kind)).toEqual([
      'cacheRead',
      'cacheWrite',
      'fresh',
      'uncached',
      'nonRead',
    ]);
    expect(projection.presentation.notes.join(' ')).toContain('write/fresh split');
    expect(
      projection.presentation.categories.find((category) => category.kind === 'cacheWrite')
        ?.availability,
    ).toBe('available');
  });

  it('counts complete zero prompts in legend coverage without assigning shares', () => {
    const analysis = testAnalysis();
    for (const call of analysis.modelCalls) {
      cacheCall(analysis, call.index, 'anthropic-messages-cache-v1', 0, 0, 0, 0);
      call.economics.cacheReadMeasured = false;
    }
    const track = projectCacheTrack(analysis);
    expect(track.presentation).toEqual(projectCachePresentation(analysis));
    expect(track.presentation.categories).toHaveLength(3);
    for (const category of track.presentation.categories) {
      expect(category).toMatchObject({
        availability: 'measuredZero',
        completeCalls: 4,
        applicableCalls: 4,
      });
    }
    for (const point of track.points) {
      expect(point).toMatchObject({
        status: 'zero',
        shareStatus: 'zeroPrompt',
        shareSegments: [],
        discontinuity: null,
      });
    }
  });

  it('keeps zero prompt denominators explicit and distinguishes unavailable policy data', () => {
    const analysis = testAnalysis();
    cacheCall(analysis, 1, 'anthropic-messages-cache-v1', 0, 0, 0, 0);
    const projection = projectCacheTrack(analysis);
    expect(projection.points[0]).toMatchObject({
      status: 'zero',
      shareStatus: 'zeroPrompt',
      shareDenominator: 0,
    });
    expect(projection.points[0].shareSegments).toEqual([]);
    expect(projectCachePresentation(testAnalysis()).categories).toEqual([]);
  });

  it('keeps known zero, partial, and missing Pi cost totals distinct', () => {
    const analysis = testAnalysis();
    analysis.modelCalls[0].cost = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 };
    analysis.modelCalls[1].cost = {
      input: 0.0000000123,
      output: 0,
      cacheRead: 0,
      cacheWrite: 0,
      total: 0.0000000123,
    };
    analysis.modelCalls[2].cost = {
      input: 0.001,
      output: null,
      cacheRead: null,
      cacheWrite: null,
      total: null,
    };
    analysis.modelCalls[3].cost = null;
    // The track plots each call's assessed cost; recorded components only matter when
    // no cost could be assessed.
    analysis.modelCalls[0].costAssessment = costAssessmentOf('free', 0);
    analysis.modelCalls[1].costAssessment = costAssessmentOf('recorded', 0.0000000123);
    analysis.modelCalls[2].costAssessment = costAssessmentOf('unknown', null);
    analysis.modelCalls[3].costAssessment = costAssessmentOf('unknown', null);

    const projection = projectCostTrack(analysis);
    expect(projection.maximum).toBe(0.0000000123);
    expect(projection.points.map(({ status }) => status)).toEqual([
      'zero',
      'known',
      'partial',
      'missing',
    ]);
    expect(projection.points[1].total).toBe(0.0000000123);
  });
});
