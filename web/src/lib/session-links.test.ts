import { describe, expect, it } from 'vitest';
import type { SessionListItem } from './api/client';
import { childSessions, sessionHref } from './session-links';

const session = (id: string, parentReference: string | null = null): SessionListItem => ({
  id,
  fileName: '',
  displayName: id,
  workingDirectory: null,
  startedAt: null,
  byteSize: null,
  modifiedAt: null,
  parentReference,
});

describe('session links', () => {
  it('lists direct children in catalogue order', () => {
    const sessions = [
      session('child-b', 'parent'),
      session('other'),
      session('grandchild', 'child-a'),
      session('parent'),
      session('child-a', 'parent'),
      session('orphan', 'missing'),
    ];
    expect(childSessions(sessions, 'parent').map(({ id }) => id)).toEqual(['child-b', 'child-a']);
  });

  it('links to a session, and from a child to the call in its parent', () => {
    expect(sessionHref('claude-code-1')).toBe('#/session/claude-code-1');
    expect(sessionHref('parent', 'child')).toBe('#/session/parent?child=child');
  });
});
