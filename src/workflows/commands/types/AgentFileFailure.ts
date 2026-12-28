import type { AgentFileCheck } from "#workflows/commands/types/AgentFileCheck.ts";

/**
 * A check of the agent files that found violations, or could not run.
 */
export interface AgentFileFailure {
  readonly check: AgentFileCheck;
  readonly error: unknown;
}
