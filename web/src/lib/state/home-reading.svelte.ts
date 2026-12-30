import type { statistics, Status } from '../api/statistics';
import { formatInteger } from '../context-river/format';

/** How long statistics must have been incomplete before the header says so. */
const worthMentioning = 2000;
const checkEvery = 1000;
// Limit rapid checks while waiting for the first publication.
const pendingChecks = 10;
const listIncomplete = { text: 'Session list incomplete' };

function describe({ status, catalogComplete, progress }: Status) {
  if (status === 'disabled' || status === 'calendarUnavailable')
    return catalogComplete ? undefined : listIncomplete;
  const { checked, total, changed } = progress;
  // A session being written to stays unread for a while, so a few are not worth mentioning.
  const few = Math.max(1, Math.min(10, total / 10));
  if (total - checked > few)
    return {
      text: `Reading sessions: ${formatInteger(checked)} of ${formatInteger(total)}`,
      progress: status === 'loading' && total > 0 ? { checked, total } : undefined,
    };
  if (changed > few) return { text: `Sessions changed during reading: ${formatInteger(changed)}` };
  if (!catalogComplete && checked >= total) return listIncomplete;
}

/**
 * Decides when to say that sessions are still being read. While they are, it checks the status
 * often, mainly for this message: reloading on every check would be more often than usual.
 * It also checks often for the first publication, because there is nothing to show without one.
 */
export class Reading {
  message = $state.raw<{ text: string; progress?: { checked: number; total: number } }>();
  private since?: number;
  private timer?: ReturnType<typeof setTimeout>;
  private request?: AbortController;
  private pending = false;
  private checkedPending = 0;
  constructor(
    private send: typeof statistics,
    private ended: () => void,
  ) {}

  /** Call with each status as it arrives. */
  note(status: Status) {
    const message = describe(status);
    this.pending = status.status === 'pending';
    if (!this.pending) this.checkedPending = 0;
    if (!message && !this.pending) return this.stop();
    if (message) {
      this.since ??= Date.now();
      if (Date.now() - this.since >= worthMentioning) this.message = message;
    } else this.since = this.message = undefined;
    // Once nothing is left to read and this is said, or the server stays pending, the usual
    // poll is enough.
    const enough = this.pending
      ? this.checkedPending >= pendingChecks
      : this.message === listIncomplete;
    if (enough) {
      clearTimeout(this.timer);
      this.timer = undefined;
    } else this.timer ??= setTimeout(() => void this.check(), checkEvery);
  }
  stop() {
    clearTimeout(this.timer);
    this.request?.abort();
    this.timer = this.since = this.message = undefined;
    this.pending = false;
    this.checkedPending = 0;
  }
  private async check() {
    this.request = new AbortController();
    const { signal } = this.request;
    try {
      const status = await this.send({ statusOnly: true }, signal);
      if (signal.aborted) return;
      const said = !!this.message;
      const waited = this.pending;
      this.timer = undefined;
      if (waited) this.checkedPending++;
      this.note(status);
      // A first publication has arrived, or a period long enough to mention has ended, so load
      // what there is without waiting.
      if (!this.pending && (waited || (said && !this.timer))) this.ended();
    } catch {
      // The five-second poll reports failures and starts this again.
      if (!signal.aborted) this.stop();
    }
  }
}
