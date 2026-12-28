import type { AgentCheckFinding } from "#runtimes/types";

/**
 * The line reporting `finding` in the agent setup check's output.
 */
export function formatAgentCheck({
  agent,
  status,
  message,
}: AgentCheckFinding): string {
  return `${agent} · ${status} · ${message}`;
}
