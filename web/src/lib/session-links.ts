import type { SessionListItem } from './api/client';
import type { ContextItem } from './types';

export function childSessionOf(item: ContextItem): string | null {
  return item.metadata.childSession || null;
}

/** A link that opens a session. From a child session, it opens the parent at the tool call that
 * started the child. */
export function sessionHref(session: string, fromChild: string | null = null): string {
  if (import.meta.env.HIGHWATER_STANDALONE) {
    const query = fromChild === null ? '' : `?${new URLSearchParams({ child: fromChild })}`;
    return `#/session/${encodeURIComponent(session)}${query}`;
  }
  const params = new URLSearchParams({ session });
  if (fromChild !== null) params.set('child', fromChild);
  return `#${params}`;
}

export function childSessions(
  sessions: readonly SessionListItem[],
  parentId: string,
): SessionListItem[] {
  return sessions.filter((session) => session.parentReference === parentId);
}
