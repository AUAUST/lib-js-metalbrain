import { listRuleGlobs } from "#instructions";
import { hasPreferredAgents } from "#runtimes";
import { listRuleOwners } from "#workflows/commands";
import { openedProjects } from "#workflows/hosting/services/openedProjects.ts";
import type { HostedProject } from "#workflows/hosting/types";

/**
 * The globs of the rule files the active generators of `project`, and those left
 * out unread, own, whether written yet or not; none without a preferred agent.
 */
export async function listGeneratedRules(
  project: HostedProject,
): Promise<readonly string[]> {
  const source = openedProjects.read(project);

  if (!hasPreferredAgents(await source.loadAgents())) {
    return [];
  }

  const owners = await listRuleOwners(source);

  return owners.flatMap(({ name }) => listRuleGlobs(name));
}
