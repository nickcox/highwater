import type { ThreadState } from '../state';
import { Button } from '../components/ui/button';

export function stateMessage(state: ThreadState): { title: string; detail: string } {
  switch (state.state) {
    case 'unknownThread':
      return { title: 'Thread not found', detail: 'This thread is no longer available in bb.' };
    case 'unsupportedAgent':
      return {
        title: 'Agent not supported',
        detail: 'The Highwater plugin supports threads from Pi, Claude Code, Codex and OpenCode.',
      };
    case 'noEnvironment':
      return {
        title: 'No machine assigned',
        detail: 'This thread needs an environment before Highwater can find its session.',
      };
    case 'noSession':
      return {
        title: 'No session yet',
        detail:
          'The context view appears after the first model call. After clearing context, send a new prompt to start a session.',
      };
    case 'installing':
      return {
        title: 'Downloading Highwater…',
        detail: 'The first download can take several minutes.',
      };
    case 'binaryMissing':
      return {
        title: 'Highwater binary not found',
        detail:
          'In the Highwater plugin settings, correct binaryPath to point to the executable, or clear it to let the plugin choose one.',
      };
    case 'startFailed':
      return { title: 'Highwater could not start', detail: state.message };
    case 'sessionNotFound':
      if (state.providerThreadId === null)
        return {
          title: 'OpenCode session not found',
          detail:
            'Check the OpenCode databases on the environment host. New sessions appear after the first assistant response.',
        };
      return {
        title: 'Session file not found',
        detail: `Highwater could not find session ${state.providerThreadId}. New session files can take a moment to appear.`,
      };
    case 'error':
      return {
        title:
          state.code === 'openCodeUnsupported'
            ? 'OpenCode needs an updated Highwater binary'
            : 'Analysis could not be updated',
        detail: state.message,
      };
  }
}
export function ContextState({
  state,
  loading,
  retry,
}: {
  state: ThreadState | null;
  loading: boolean;
  retry: () => void;
}) {
  if (!state)
    return (
      <div className="p-4 text-sm text-muted-foreground" role="status">
        Preparing Highwater and loading the session…
      </div>
    );
  const message = stateMessage(state);
  return (
    <section
      className="space-y-3 p-4 text-sm text-foreground"
      role={state.state === 'error' ? 'alert' : 'status'}
    >
      <h2 className="font-medium">{message.title}</h2>
      <p className="break-words text-muted-foreground">{message.detail}</p>
      <div className="flex flex-wrap items-center gap-3">
        {state.state !== 'installing' && (
          <Button appearance="retry" disabled={loading} onClick={retry}>
            {loading ? 'Updating…' : 'Retry'}
          </Button>
        )}
        {state.state === 'binaryMissing' && (
          <a
            className="text-primary underline"
            href="https://github.com/nickcox/highwater#install"
            target="_blank"
            rel="noreferrer"
          >
            Install instructions
          </a>
        )}
      </div>
    </section>
  );
}
