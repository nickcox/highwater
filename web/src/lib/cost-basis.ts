import type { EconomicsCostBasis } from './types';

export interface CostBasisCopy {
  label: string;
  totalLabel: string;
  promptLabel: string;
  componentPrefix: string;
  basisLabel: string;
  note: string;
}

export const RECORDED_ZERO_NOTE =
  '$0 usually means the agent had no price for the model, such as on a subscription login.';

const COST_BASIS_COPY: Record<EconomicsCostBasis, CostBasisCopy> = {
  piModelRates: {
    label: 'Cost recorded by Pi',
    totalLabel: 'Total cost recorded by Pi',
    promptLabel: 'Input cost recorded by Pi',
    componentPrefix: 'Pi-rate',
    basisLabel: 'Configured Pi model rates',
    note: `Pi records cost using its configured model rates. ${RECORDED_ZERO_NOTE}`,
  },
  sourceModelRates: {
    label: 'Cost recorded by the agent',
    totalLabel: 'Total cost recorded by the agent',
    promptLabel: 'Input cost recorded by the agent',
    componentPrefix: 'Agent rate',
    basisLabel: 'Model rates set by the agent',
    note: `The agent records cost using its configured model rates. ${RECORDED_ZERO_NOTE}`,
  },
  providerReported: {
    label: 'Provider-reported cost',
    totalLabel: 'Provider-reported cost total',
    promptLabel: 'Provider-reported prompt cost',
    componentPrefix: 'Reported',
    basisLabel: 'Provider-reported',
    note: 'The provider reported these costs.',
  },
  unknown: {
    label: 'Reported cost',
    totalLabel: 'Reported cost total',
    promptLabel: 'Reported prompt cost',
    componentPrefix: 'Reported',
    basisLabel: 'Not identified',
    note: 'The cost basis is not identified.',
  },
};

/** Claude Code records token usage but no cost, so there is no recorded cost to
 * describe; the session's costs come from the price table. */
const CLAUDE_CODE_COPY: CostBasisCopy = {
  ...COST_BASIS_COPY.unknown,
  basisLabel: 'None: Claude Code records no cost',
  note: 'Claude Code records token usage but no cost for each call, so costs are calculated from the price table.',
};

const CODEX_COPY: CostBasisCopy = {
  ...COST_BASIS_COPY.unknown,
  basisLabel: 'None: Codex records no cost',
  note: 'Codex records token usage but no cost for each call, so costs are calculated from the price table.',
};

/** VS Code Copilot records what it charged for each call, in credits, but no components. */
const VSCODE_COPILOT_COPY: CostBasisCopy = {
  ...COST_BASIS_COPY.unknown,
  label: 'Cost recorded by VS Code Copilot Chat',
  totalLabel: 'Total cost recorded by VS Code Copilot Chat',
  basisLabel: 'Copilot credits, at $0.01 a credit',
  note: 'VS Code Copilot Chat records what it charged for each call in credits, in its trace database, and for each request in the session file. Calls without a record are priced from the price table.',
};

/** Copilot's session file records what it charged for each call, in credits. */
const COPILOT_COPY: CostBasisCopy = {
  ...VSCODE_COPILOT_COPY,
  label: 'Cost recorded by Copilot app and CLI',
  totalLabel: 'Total cost recorded by Copilot app and CLI',
  note: 'Copilot app and CLI record what they charged for each call in credits, in the session file. Calls without a record are priced from the price table.',
};

export function knownCostBasis(basis: string): basis is EconomicsCostBasis {
  return Object.prototype.hasOwnProperty.call(COST_BASIS_COPY, basis);
}

export function describeCostBasis(basis: EconomicsCostBasis, source?: string): CostBasisCopy {
  if (!knownCostBasis(basis)) return COST_BASIS_COPY.unknown;
  if (source === 'claude-code') return CLAUDE_CODE_COPY;
  if (source === 'codex') return CODEX_COPY;
  if (source === 'vscode-copilot') return VSCODE_COPILOT_COPY;
  if (source === 'copilot') return COPILOT_COPY;
  return COST_BASIS_COPY[basis];
}

export function isPiSource(source: string): boolean {
  return source === 'pi';
}
