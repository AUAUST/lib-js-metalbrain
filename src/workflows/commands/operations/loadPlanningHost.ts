import { join } from "node:path";

import { cache } from "@auaust/toolkit/function";

import { gitReader, type PlanningHost } from "#tools/planning/host";
import { issueCache } from "#tools/planning/reads/constants";
import { createDisclosurePolicy } from "#workflows/commands/adapters/createDisclosurePolicy.ts";
import { createDraftSettler } from "#workflows/commands/adapters/createDraftSettler.ts";
import { createProjectRepositoryReader } from "#workflows/commands/adapters/createProjectRepositoryReader.ts";
import { loadWorkspace } from "#workflows/commands/operations/loadWorkspace.ts";
import type { ProjectSource } from "#workflows/commands/ports";

async function buildPlanningHost(source: ProjectSource): Promise<PlanningHost> {
  const { root, syncCommand, host } = source;

  const [
    workspace,
    { contract, repositories },
    { wordCaps },
    located,
  ] = await Promise.all([
    loadWorkspace(source),
    source.loadGithub(),
    source.loadAgents(),
    host.locateCache?.(issueCache),
  ]);

  return {
    workspace,
    repositoryOption: source.describeOption("github.repository"),
    reporter: source.reporter,
    disclosure: createDisclosurePolicy(source),
    options: { contract, repositories },
    wordCaps,
    sheetCommand: syncCommand,
    cache: located ?? join(root, "node_modules", ".cache", issueCache),
    git: { ...gitReader, ...createProjectRepositoryReader(source) },
    settler: createDraftSettler(source),
  };
}

/**
 * What planning receives in a project, built once per source.
 */
export const loadPlanningHost = cache(buildPlanningHost);
