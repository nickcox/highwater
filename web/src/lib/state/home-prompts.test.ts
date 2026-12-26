import { describe, expect, it } from 'vitest';
import type { SessionListItem } from '../api/client';
import { firstPrompts, promptLine, type Listing } from './home-prompts';

const session = (id: string, firstPrompt?: string) => ({ id, firstPrompt }) as SessionListItem;
const at = { generation: 'g', catalogRevision: '2' };
const listing = (...sessions: SessionListItem[]): Listing => ({ ...at, sessions });

describe('first prompts for Home rows', () => {
  it('joins only a list from the same publication as the statistics', () => {
    const list = listing(session('a', 'Fix it'), session('b'));
    for (const status of [
      undefined,
      { ...at, catalogRevision: '3' },
      { ...at, generation: 'other' },
    ])
      expect(firstPrompts(undefined, status, list)).toBeUndefined();
    expect([...firstPrompts(undefined, at, list)!.byId.keys()]).toEqual(['a']);
  });

  it('keeps matched prompts while the revisions differ, then takes the new list', () => {
    const matched = firstPrompts(undefined, at, listing(session('a', 'Fix it')));
    const newer = {
      ...at,
      catalogRevision: '3',
      sessions: [session('a', 'Changed'), session('b', 'New')],
    };
    expect(firstPrompts(matched, at, newer)).toBe(matched);
    expect(firstPrompts(matched, undefined, newer)).toBe(matched);
    const next = firstPrompts(matched, { ...at, catalogRevision: '3' }, newer)!;
    expect(next.byId.get('a')?.firstPrompt).toBe('Changed');
    expect(next.byId.get('b')?.firstPrompt).toBe('New');
  });

  it('keeps the same object when no prompt changed, and nothing from another server', () => {
    const matched = firstPrompts(undefined, at, listing(session('a', 'Fix it')));
    expect(firstPrompts(matched, at, listing(session('a', 'Fix it'), session('b')))).toBe(matched);
    const restarted = { ...at, generation: 'h', sessions: [] };
    expect(firstPrompts(matched, at, restarted)).toBeUndefined();
    expect(firstPrompts(matched, { ...at, generation: 'h' }, listing())).toBeUndefined();
  });

  it('shows the catalogue text without repeating the title', () => {
    expect(promptLine(session('a', '## Review\nthis'), 'Project · abc')).toEqual({
      text: 'Review\nthis',
      full: '## Review\nthis',
    });
    expect(promptLine(session('a', '# Fix  the\ntests '), 'Fix the tests')).toBeUndefined();
    expect(promptLine(session('a', '   '), 'Title')).toBeUndefined();
    expect(promptLine(session('a'), 'Title')).toBeUndefined();
    expect(promptLine(undefined, 'Title')).toBeUndefined();
  });
});
