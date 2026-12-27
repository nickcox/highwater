import { describe, expect, it } from 'vitest';
import type { SessionListItem } from './api/client';
import {
  formatByteSize,
  harnessName,
  pickerTitle,
  projectOf,
  formatSessionTime,
  sessionDetailLine,
  sessionLabels,
} from './session-label';

const now = new Date(2026, 9, 11, 12, 0);
const session = (overrides: Partial<SessionListItem>): SessionListItem => ({
  id: 'pi-one',
  harness: 'pi',
  displayName: 'Highwater · 01a11eea',
  fileName: 'one.jsonl',
  workingDirectory: '/code/Highwater',
  startedAt: null,
  modifiedAt: null,
  byteSize: null,
  ...overrides,
});

describe('session labels', () => {
  it('uses Pi for a missing agent even when the reference looks like another agent', () => {
    expect(harnessName(session({ id: 'vscode-copilot-example', harness: undefined }))).toBe('Pi');
  });

  it('handles Windows paths and missing directories when no project was supplied', () => {
    expect(projectOf(session({ workingDirectory: 'C:\\code\\project\\' }))).toBe('project');
    expect(projectOf(session({ workingDirectory: null }))).toBeNull();
  });

  it('formats start times in local time, with the year only when it differs', () => {
    const thisYear = new Date(2026, 9, 9, 15, 27).toISOString();
    const lastYear = new Date(2025, 0, 2, 8, 5).toISOString();
    expect(formatSessionTime(thisYear, now)).not.toMatch(/2026/);
    expect(formatSessionTime(thisYear, now)).toMatch(/9/);
    expect(formatSessionTime(lastYear, now)).toMatch(/2025/);
    expect(formatSessionTime(null, now)).toBeNull();
    expect(formatSessionTime('not a date', now)).toBeNull();
  });

  it('counts repeated fork markers but preserves a single marker', () => {
    expect(pickerTitle(session({ displayName: 'Review (fork) (fork) (fork)' }))).toBe(
      'Review (fork ×3)',
    );
    expect(pickerTitle(session({ displayName: 'Review (fork)' }))).toBe('Review (fork)');
  });

  it('formats file sizes', () => {
    expect(formatByteSize(512)).toBe('512 B');
    expect(formatByteSize(2_126_721)).toMatch(/^2(\.0)? MB$/);
    expect(formatByteSize(null)).toBeNull();
  });

  it('adds the harness and last-changed time, and disambiguates identical labels', () => {
    const changed = new Date(2026, 9, 9, 15, 27).toISOString();
    const started = new Date(2026, 8, 1, 9, 0).toISOString();
    const labels = sessionLabels(
      [
        session({ id: 'pi-a', startedAt: started, modifiedAt: changed, fileName: 'a.jsonl' }),
        session({ id: 'pi-b', startedAt: started, modifiedAt: changed, fileName: 'b.jsonl' }),
        session({
          id: 'opencode-c',
          harness: 'opencode',
          displayName: 'Fix tests',
          parentReference: 'x',
        }),
      ],
      true,
      now,
    );
    expect(labels.get('pi-a')).toMatch(/^\[Pi\] Highwater · 01a11eea · .+ · a\.jsonl$/);
    expect(labels.get('pi-a')).toContain(formatSessionTime(changed, now)!);
    expect(labels.get('pi-a')).not.toContain(formatSessionTime(started, now)!);
    expect(labels.get('pi-b')).toMatch(/· b\.jsonl$/);
    expect(labels.get('opencode-c')).toBe('[OpenCode] Fix tests · Highwater · child session');
  });

  it('uses the resolved project, including an explicit No project', () => {
    const labels = sessionLabels(
      [session({ id: 'a', project: 'Mapped' }), session({ id: 'b', project: null })],
      false,
    );
    expect(labels.get('a')).toContain(' · Mapped');
    expect(labels.get('b')).toContain(' · No project');
  });

  it('describes the selected session in one line', () => {
    const line = sessionDetailLine(
      session({ startedAt: new Date(2026, 9, 9, 15, 27).toISOString(), byteSize: 2048 }),
      now,
    );
    expect(line).toMatch(/^Started .+ · 2 KB · \/code\/Highwater$/);
  });
});
