export const agentNames = {
  pi: ['Pi'],
  opencode: ['OpenCode'],
  'claude-code': ['Claude Code'],
  codex: ['Codex'],
  copilot: ['Copilot app and CLI', 'Copilot'],
  'vscode-copilot': ['VS Code Copilot Chat', 'VS Code Copilot'],
} as const;

export type KnownAgent = keyof typeof agentNames;

function namesFor(source: string | undefined): readonly [name: string, badge?: string] | undefined {
  return source !== undefined && Object.prototype.hasOwnProperty.call(agentNames, source)
    ? agentNames[source as KnownAgent]
    : undefined;
}

export function agentName(source: string): string {
  return namesFor(source)?.[0] ?? 'the agent';
}

export function shortAgentBadge(source: string | undefined): string | undefined {
  return namesFor(source)?.[1];
}
