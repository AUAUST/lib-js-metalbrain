import { looseObject, optional, string } from "valibot";

import { createGlobMatcher } from "#foundation/filesystem";
import { listRunFiles } from "#metalbrain/claude/checks/operations/listRunFiles.ts";
import { isWithin, relativeWithin } from "#metalbrain/files";
import {
  findCheckout,
  mainAgent,
  resolveHookDirectory,
  type HookContext,
} from "#metalbrain/hooks";
import {
  handoffsDirectory,
  reportsDirectory,
} from "#metalbrain/instructions/constants";
import { recordFiles } from "#metalbrain/kinds/constants";
import { issueDraftsDirectory } from "#metalbrain/planning/constants";
import {
  getAgentDefinitions,
  validateHookPayload,
  type HookVerdict,
} from "#metalbrain/runtimes";
import type { ClaudeHost, ClaudeProject } from "#metalbrain/claude/ports";
import type { Directory, Files } from "#types";

const payloadSchema = looseObject({
  session_id: string(),
  agent_id: optional(string()),
  agent_type: optional(string()),
  cwd: string(),
});

/**
 * The agents' records and working files, which no code reads.
 */
const isAgentFile = createGlobMatcher([
  ...recordFiles,
  ...[handoffsDirectory, issueDraftsDirectory, reportsDirectory].map(
    (directory) => `${directory}**`,
  ),
]);

async function isGatedAgent(
  project: ClaudeProject,
  name: string,
): Promise<boolean> {
  const definitions = getAgentDefinitions(await project.loadInstructions());

  return definitions.some(({ entry }) => {
    return entry.name === name && entry.gate === true;
  });
}

async function listGatedFiles(
  { root: project }: ClaudeProject,
  root: Directory,
  run: { readonly session: string; readonly agent: string },
): Promise<Files> {
  const checkout = await findCheckout(project);

  if (checkout === undefined) {
    return [];
  }

  const files = await listRunFiles(root, run, checkout.root);

  return files.filter((file) => {
    return (
      !isWithin(project, file) || !isAgentFile(relativeWithin(project, file))
    );
  });
}

/**
 * Stop and SubagentStop from a gated agent's frontmatter: refuses a stop its host
 * refuses over the uncommitted files the run changed. A run that changed none
 * but agents' records and working files stops freely, as does a main session
 * unless it runs a gated agent.
 */
export async function gateStop(
  host: ClaudeHost,
  payload: unknown,
  { root }: HookContext,
): Promise<HookVerdict | undefined> {
  const {
    session_id: session,
    agent_id: agent = mainAgent,
    agent_type: role,
    cwd,
  } = validateHookPayload(payloadSchema, payload, "Claude Code");

  const directory = resolveHookDirectory(cwd);

  const main = agent === mainAgent;

  if (main && role === undefined) {
    return;
  }

  const project = await host.loadProject(directory);

  if (main && role !== undefined && !(await isGatedAgent(project, role))) {
    return;
  }

  const files = await listGatedFiles(project, root, { session, agent });

  if (files.length === 0) {
    return;
  }

  const { checkStop } = await host.loadGuards(directory);

  const reason = await checkStop?.(directory, {
    runtime: "claude",
    session,
    agent,
    files,
  });

  return reason === undefined ? undefined : { decision: "deny", reason };
}
