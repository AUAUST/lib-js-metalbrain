import { openedProjects } from "#metalbrain/hosting/services/openedProjects.ts";
import { listRuleGlobs } from "#metalbrain/instructions";
import { hasPreferredAgents } from "#metalbrain/runtimes";
import type { HostedProject } from "#metalbrain/hosting/types";

/**
 * The globs of the rule files the active generators of `project` own, whether
 * written yet or not; none without a preferred agent.
 */
export async function listGeneratedRules(
  project: HostedProject,
): Promise<readonly string[]> {
  const source = openedProjects.read(project);

  if (!hasPreferredAgents(await source.loadAgents())) {
    return [];
  }

  const generators = await source.loadRuleGenerators();

  return generators.flatMap(({ generator }) => listRuleGlobs(generator.name));
}
