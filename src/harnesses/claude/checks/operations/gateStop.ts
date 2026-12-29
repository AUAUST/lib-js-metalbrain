import { realpath } from "node:fs/promises";
import { join } from "node:path";

import { looseObject, optional, string } from "valibot";

import { isWithin, relativeWithin } from "#foundation/filesystem";
import { listRunFiles } from "#harnesses/claude/checks/operations/listRunFiles.ts";
import { raiseClaudeEvent } from "#harnesses/claude/checks/operations/raiseClaudeEvent.ts";
import { readRunEdits } from "#harnesses/claude/checks/operations/readRunEdits.ts";
import { toHookMoment } from "#harnesses/claude/checks/utils/toHookMoment.ts";
import {
  mainAgent,
  resolveHookDirectory,
  type HookContext,
  type HookReply,
} from "#hooks";
import { getAgentDefinitions, validateHookPayload } from "#runtimes";
import type { ClaudeHost, ClaudeProject } from "#harnesses/claude/ports";

const missedCommands = "This project has no Git checkout, which alone tells the files shell commands change: the check before the run stopped covered only those it edited.";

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
 * run, a main session's only when it runs a gated agent. Outside a Git checkout,
 * its files are those it edited in the project, telling when it ran commands too.
 *
 * @throws {Error} When the payload has another shape, or a check failed.
 */
export async function gateStop(
  host: ClaudeHost,
  payload: unknown,
  { root }: HookContext,
): Promise<HookReply | undefined> {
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

  let missed = false;

  const verdict = await raiseClaudeEvent(host, "stop", {
    ...moment,
    async listChangedFiles() {
      const checkout = await host.findCheckout(project.root);

      if (checkout !== undefined) {
        return listRunFiles(host, root, moment.run, checkout.root);
      }

      const [{ edited, ranCommands }, realRoot] = await Promise.all([
        readRunEdits(root, moment.run),
        realpath(project.root),
      ]);

      missed = ranCommands;

      return [...edited]
        .filter((file) => isWithin(realRoot, file))
        .map((file) => join(project.root, relativeWithin(realRoot, file)));
    },
  });

  if (!missed) {
    return verdict;
  }

  switch (verdict?.decision) {
    case "deny": {
      return {
        ...verdict,
        reason: `${verdict.reason}\n${missedCommands}`,
      };
    }

    case "context": {
      return {
        ...verdict,
        context: `${verdict.context}\n${missedCommands}`,
      };
    }

    default: {
      return { decision: "notice", notice: missedCommands };
    }
  }
}
