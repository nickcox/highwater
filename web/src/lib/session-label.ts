import type { SessionListItem } from './api/client';
import { agentName } from './agent-names';

export function formatSessionDuration(ms: number): string {
  const minutes = ms / 60000;
  return minutes < 60
    ? `${Math.round(minutes)} min`
    : minutes < 1440
      ? `${(minutes / 60).toFixed(1)} h`
      : `${(minutes / 1440).toFixed(1)} d`;
}

const sameYear = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
});
const otherYear = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});
const sizeFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });

export function formatSessionTime(iso: string | null, now = new Date()): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return (date.getFullYear() === now.getFullYear() ? sameYear : otherYear).format(date);
}

export function formatByteSize(bytes: number | null): string | null {
  if (bytes === null || !Number.isFinite(bytes) || bytes < 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${sizeFormat.format(bytes / 1024)} KB`;
  return `${sizeFormat.format(bytes / (1024 * 1024))} MB`;
}

export function harnessName(session: SessionListItem): string {
  return agentName(session.harness ?? 'pi');
}

export function pickerTitle(s: SessionListItem): string {
  return s.displayName.replace(/(?:\s+\(fork\)){2,}$/i, (suffix) => {
    const count = suffix.split('(').length - 1;
    return ` (fork ×${count})`;
  });
}

export function projectOf(session: SessionListItem): string | null {
  // Older servers only send the directory. An explicit null means No project.
  if (session.project !== undefined) return session.project;
  return (
    session.workingDirectory
      ?.replace(/[\\/]+$/, '')
      .split(/[\\/]/)
      .pop() || null
  );
}

/** Use the sort time in the label and append file names if needed to distinguish sessions. */
export function sessionLabels(
  sessions: readonly SessionListItem[],
  showHarness: boolean,
  now = new Date(),
): Map<string, string> {
  const base = new Map(
    sessions.map((session) => {
      const project = session.project === null ? 'No project' : projectOf(session);
      const parts = [pickerTitle(session)];
      if (project) parts.push(project);
      const changed = formatSessionTime(session.modifiedAt, now);
      if (changed) parts.push(changed);
      if (session.parentReference)
        parts.push(
          session.subagentType ? `child session · ${session.subagentType}` : 'child session',
        );
      const prefix = showHarness ? `[${harnessName(session)}] ` : '';
      return [session.id, `${prefix}${parts.join(' · ')}`];
    }),
  );
  const counts = new Map<string, number>();
  for (const label of base.values()) counts.set(label, (counts.get(label) ?? 0) + 1);
  return new Map(
    sessions.map((session) => {
      const label = base.get(session.id)!;
      return [
        session.id,
        counts.get(label)! > 1 ? `${label} · ${session.fileName || session.id}` : label,
      ];
    }),
  );
}

export function sessionDetailLine(session: SessionListItem, now = new Date()): string {
  return [
    formatSessionTime(session.startedAt, now) &&
      `Started ${formatSessionTime(session.startedAt, now)}`,
    formatSessionTime(session.modifiedAt, now) &&
      `last changed ${formatSessionTime(session.modifiedAt, now)}`,
    formatByteSize(session.byteSize),
    session.workingDirectory,
  ]
    .filter(Boolean)
    .join(' · ');
}
