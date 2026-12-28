import { attributeAgentCommits } from "#runtimes/utils/attributeAgentCommits.ts";
import type { AgentCommitLister } from "#runtimes/ports";
import type { AgentProgress, AgentRun } from "#runtimes/types";

/**
 * The progress of each run of `runs` whose brief names issues, from the commits
 * `listCommits` reads.
 */
export async function readAgentProgress(
  runs: readonly AgentRun[],
  listCommits: AgentCommitLister,
): Promise<ReadonlyMap<AgentRun, AgentProgress>> {
  return attributeAgentCommits(runs, await listCommits());
}
