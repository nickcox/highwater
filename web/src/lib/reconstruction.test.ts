import { cleanup, render, screen } from '@testing-library/svelte';
import { indexTestAnalysis } from './testing/wire-analysis';
import { afterEach, describe, expect, it } from 'vitest';
import { assertReconstruction } from './reconstruction';
import { testAnalysis } from './context-river/test-data';
import SessionSummary from './components/SessionSummary.svelte';

afterEach(cleanup);

describe('source reconstruction coverage', () => {
  it('accepts omitted coverage or explicit qualifications for OpenCode', () => {
    const analysis = testAnalysis();
    analysis.session.source = 'opencode';
    expect(() => assertReconstruction(analysis)).not.toThrow();
    analysis.reconstruction = {
      status: 'partial',
      explanationCodes: ['missingHistoricalSystemPrompt', 'unknownOutputAccounting'],
    };
    expect(() => assertReconstruction(analysis)).not.toThrow();
  });
  it('accepts Claude Code limitation codes', () => {
    const analysis = testAnalysis();
    analysis.session.source = 'claude-code';
    analysis.reconstruction = {
      status: 'partial',
      explanationCodes: [
        'missingHistoricalSystemPrompt',
        'missingHistoricalToolDefinitions',
        'unrecordedHarnessCalls',
        'unverifiedCompactionRetention',
        'unrenderedAttachments',
        'repairedCompactionLink',
      ],
    };
    expect(() => assertReconstruction(analysis)).not.toThrow();
  });
  it('shows one generic warning for unfamiliar reconstruction limits', () => {
    const analysis = testAnalysis();
    analysis.reconstruction = {
      status: 'partial',
      explanationCodes: ['constructor', 'toString', '__proto__', 'future'],
    };
    render(SessionSummary, { props: { indexed: indexTestAnalysis(analysis) } });
    expect(screen.getAllByText(/only partially reconstructed/)).toHaveLength(1);
  });
  it('rejects invalid, duplicated, and empty qualifications', () => {
    for (const codes of [
      [],
      [''],
      ['unknownOutputAccounting', 'unknownOutputAccounting'],
      [{} as never],
    ]) {
      const analysis = testAnalysis();
      analysis.reconstruction = { status: 'partial', explanationCodes: codes };
      expect(() => assertReconstruction(analysis)).toThrow(/coverage/);
    }
  });
  it('explains the reconstruction limits in the estimate-quality note, outside Session details', () => {
    const analysis = testAnalysis();
    analysis.reconstruction = {
      status: 'partial',
      explanationCodes: ['missingHistoricalSystemPrompt', 'unknownOutputAccounting'],
    };
    const { container } = render(SessionSummary, {
      props: { indexed: indexTestAnalysis(analysis) },
    });
    const note = container.querySelector('#estimate-quality-note')!;
    expect(note).toHaveTextContent('Historical system instructions are not recorded completely.');
    expect(note).toHaveTextContent('Output/reasoning overlap is unverified');
    expect(note.closest('details')).toBeNull();
    expect(screen.queryByRole('complementary', { name: 'Reconstruction coverage' })).toBeNull();
  });
});
