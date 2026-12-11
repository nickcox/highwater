import type { CallTiming } from '../types';

const RATE = 'The rate is reported output, including reasoning, over that time.';

/** What a call's response time measures, if available. */
export function timingExplanation(basis: CallTiming['basis'], needsTrace: boolean): string {
  switch (basis) {
    case 'vscode-copilot-trace-spans':
      return `From when VS Code Copilot Chat sent the request to the end of the response, according to its trace. ${RATE}`;
    case 'copilot-usage-duration':
      return `From the request to the end of the response, as recorded by Copilot app and CLI. ${RATE}`;
    case 'pi-message-timestamps':
      return `From Pi starting the response to recording it, including waiting and retries. ${RATE}`;
    default:
      return needsTrace
        ? 'Response time and output rate require timing from the VS Code Copilot Chat trace, not the chat session file.'
        : 'Response time and output rate are unavailable for this call.';
  }
}

export function responseDuration(ms: number | null): string {
  if (ms === null) return 'Unavailable';
  if (ms < 1000) return `${ms.toLocaleString()} ms`;
  if (ms < 60000) return `${(ms / 1000).toLocaleString(undefined, { maximumFractionDigits: 2 })} s`;
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60).toLocaleString()}m ${(seconds % 60).toLocaleString()}s`;
}

export function effectiveOutputRate(rate: number | null): string {
  if (rate === null) return 'Unavailable';
  if (rate > 0 && rate < 0.01) return '<0.01 tok/s';
  return `${rate.toLocaleString(undefined, { maximumFractionDigits: 2 })} tok/s`;
}
