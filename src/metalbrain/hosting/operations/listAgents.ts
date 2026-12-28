import { ownAgents } from "#metalbrain/commands/constants";
import type { HostedAgent } from "#metalbrain/hosting/types";

/**
 * The agents metalbrain has a runtime for.
 */
export function listAgents(): Promise<readonly HostedAgent[]> {
  return Promise.resolve(
    ownAgents.map(({ name, variables }) => {
      return { name, shellVariable: variables.shell };
    }),
  );
}
