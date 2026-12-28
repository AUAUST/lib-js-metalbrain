import type { AgentRuntime } from "#metalbrain/runtimes/ports";

/**
 * The ID of the agent session `environment` belongs to, by the variable each of
 * `runtimes` holds it in; `undefined` outside any.
 */
export function findAgentSession(
  runtimes: readonly AgentRuntime[],
  environment: Readonly<Record<string, string | undefined>>,
): string | undefined {
  return runtimes
    .flatMap(({ variables }) => {
      return variables?.session ?? [];
    })
    .map((variable) => environment[variable])
    .find((session) => {
      return session !== undefined && session !== "";
    });
}
