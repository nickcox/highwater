import type { SessionListItem } from '../api/client';
import type { Status } from '../api/statistics';
import { pickerFirstPrompt } from '../session-browser';

/** The session list the page has loaded, and the publication it belongs to. */
export interface Listing {
  generation: string;
  catalogRevision: string;
  sessions: readonly SessionListItem[];
}

/** First prompts by session ID, from the last list that matched the statistics. */
export interface Prompts {
  generation: string;
  byId: ReadonlyMap<string, SessionListItem>;
}

/**
 * The list and the statistics are fetched separately, so their revisions differ for a moment after
 * each change. Prompts that matched before stay until they match again, so that rows do not move
 * twice. Nothing is kept from another server generation.
 */
export function firstPrompts(
  previous: Prompts | undefined,
  status: Pick<Status, 'generation' | 'catalogRevision'> | undefined,
  { generation, catalogRevision, sessions }: Listing,
): Prompts | undefined {
  if (previous && [status?.generation, generation].some((g) => g && g !== previous?.generation))
    previous = undefined;
  if (status?.generation !== generation || status.catalogRevision !== catalogRevision)
    return previous;
  const byId = new Map(sessions.filter((s) => s.firstPrompt).map((s) => [s.id, s]));
  const same =
    previous?.generation === generation &&
    previous.byId.size === byId.size &&
    [...byId].every(([id, s]) => previous.byId.get(id)?.firstPrompt === s.firstPrompt);
  return same ? previous : { generation, byId };
}

/** The catalogue’s first prompt, unless it repeats the title. */
export function promptLine(session: SessionListItem | undefined, title: string) {
  if (!session) return;
  const words = (text: string) => text.trim().replace(/\s+/g, ' ');
  const text = pickerFirstPrompt(session);
  if (words(text) && words(text) !== words(title)) return { text, full: session.firstPrompt };
}
