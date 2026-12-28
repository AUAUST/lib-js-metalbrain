import { ownAgents } from "#metalbrain/commands/constants";
import type { HostedAgent } from "#metalbrain/hosting/types";

/**
 * The agents metalbrain has a runtime for.
 */
export function listAgents(): readonly HostedAgent[] {
  return ownAgents.map(({ name, variables }) => {
    return { name, shellVariable: variables.shell };
  });
}
