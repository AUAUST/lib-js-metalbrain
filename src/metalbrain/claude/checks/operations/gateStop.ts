import { looseObject, optional, string } from "valibot";

import { listRunFiles } from "#metalbrain/claude/checks/operations/listRunFiles.ts";
import { raiseClaudeEvent } from "#metalbrain/claude/checks/operations/raiseClaudeEvent.ts";
import { toHookMoment } from "#metalbrain/claude/checks/utils/toHookMoment.ts";
import {
  mainAgent,
  resolveHookDirectory,
  type HookContext,
  type HookVerdict,
} from "#metalbrain/hooks";
import { getAgentDefinitions, validateHookPayload } from "#metalbrain/runtimes";
import type { ClaudeHost, ClaudeProject } from "#metalbrain/claude/ports";

const payloadSchema = looseObject({
  session_id: string(),
  agent_id: optional(string()),
  agent_type: optional(string()),
  cwd: string(),
});

async function isGatedAgent(
  project: ClaudeProject,
  name: string,
): Promise<boolean> {
  const definitions = getAgentDefinitions(await project.loadInstructions());

  return definitions.some(({ entry }) => {
    return entry.name === name && entry.gate === true;
  });
}

/**
 * Stop and SubagentStop from a gated agent's frontmatter: raises the stop of the
 * run, a main session's only when it runs a gated agent.
 *
 * @throws {Error} When the payload has another shape, or a check failed.
 */
export async function gateStop(
  host: ClaudeHost,
  payload: unknown,
  { root }: HookContext,
): Promise<HookVerdict | undefined> {
  const parsed = validateHookPayload(payloadSchema, payload, "Claude Code");

  const moment = toHookMoment(parsed, root);

  const { agent, role } = moment.run;

  const main = agent === mainAgent;

  if (main && role === undefined) {
    return;
  }

  const project = await host.loadProject(resolveHookDirectory(parsed.cwd));

  if (main && role !== undefined && !(await isGatedAgent(project, role))) {
    return;
  }

  return raiseClaudeEvent(host, "stop", {
    ...moment,
    async listChangedFiles() {
      const checkout = await host.findCheckout(project.root);

      return checkout === undefined
        ? []
        : listRunFiles(host, root, moment.run, checkout.root);
    },
  });
}
