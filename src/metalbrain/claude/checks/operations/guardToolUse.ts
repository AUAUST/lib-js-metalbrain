import { looseObject, optional, parse, string } from "valibot";

import { holdsTrapWord } from "#metalbrain/claude/checks/utils/holdsTrapWord.ts";
import { readCommandNeeds } from "#metalbrain/claude/checks/utils/readCommandNeeds.ts";
import type { ClaudeHost } from "#metalbrain/claude/ports";
import type { HookContext, HookVerdict } from "#metalbrain/hooks";
import type { HookConditions } from "#metalbrain/runtimes";

const payloadSchema = looseObject({
  cwd: string(),
  tool_name: string(),
  agent_id: optional(string()),
  agent_type: optional(string()),
  tool_input: looseObject({
    command: optional(string()),
  }),
});

/**
 * Runs the guards a shell command needs, each apart, `skip` receiving what
 * kept one from running.
 */
async function guardBash(
  host: ClaudeHost,
  payload: unknown,
  { cwd, command }: { readonly cwd: string; readonly command: string },
  { trapWords }: Partial<HookConditions>,
  skip: (error: unknown) => undefined,
): Promise<HookVerdict | undefined> {
  const needs = readCommandNeeds(command);

  if (needs.git) {
    const {
      guardGit,
    } = await import("#metalbrain/claude/checks/operations/guardGit.ts");

    const verdict = await guardGit(host, payload).catch(skip);

    if (verdict !== undefined) {
      return verdict;
    }
  }

  async function listHostTraps() {
    if (trapWords !== undefined && !holdsTrapWord(command, trapWords)) {
      return [];
    }

    const { listBinaryTraps } = await host.loadGuards(cwd);

    const listed = (await listBinaryTraps?.()) ?? [];

    return listed.filter(({ words }) => holdsTrapWord(command, words));
  }

  const traps = (await listHostTraps().catch(skip)) ?? [];

  if (needs.git || needs.issues || needs.traps || traps.length > 0) {
    const {
      guardShell,
    } = await import("#metalbrain/claude/checks/operations/guardShell.ts");

    const verdict = await guardShell(traps, payload).catch((error: unknown) => {
      skip(error);

      return guardShell([], payload);
    });

    if (verdict !== undefined) {
      return verdict;
    }
  }

  if (!needs.issues) {
    return;
  }

  const {
    guardGithub,
  } = await import("#metalbrain/claude/checks/operations/guardGithub.ts");

  return guardGithub(host, payload).catch(skip);
}

function addFailure(verdict: HookVerdict, failure: string): HookVerdict {
  return verdict.decision === "deny"
    ? { ...verdict, reason: `${verdict.reason}\n${failure}` }
    : {
        ...verdict,
        context: `${verdict.context}\n${failure}`,
        notify: true,
      };
}

/**
 * PreToolUse on Bash, Agent, Task and SendMessage: returns the first denial or
 * notice of the guards the tool call needs, each loaded only then. Opens each
 * shell call an agent's run may make, to tell the files it changes.
 *
 * @throws What kept a guard from running, once the others let the call through.
 */
export async function guardToolUse(
  host: ClaudeHost,
  payload: unknown,
  { root }: HookContext,
  conditions: Partial<HookConditions> = {},
): Promise<HookVerdict | undefined> {
  const {
    cwd,
    tool_name: tool,
    agent_id: agent,
    agent_type: role,
    tool_input: { command = "" },
  } = parse(payloadSchema, payload);

  if (tool === "Bash") {
    const failures: unknown[] = [];

    const verdict = await guardBash(
      host,
      payload,
      { cwd, command },
      conditions,
      (error) => {
        failures.push(error);
      },
    );

    if (
      verdict?.decision !== "deny" &&
      (agent !== undefined || role !== undefined)
    ) {
      const [{ openShellCall }, { parseToolPayload }] = await Promise.all([
        import("#metalbrain/claude/checks/operations/openShellCall.ts"),
        import("#metalbrain/claude/hooks"),
      ]);

      await openShellCall(root, parseToolPayload(payload), cwd);
    }

    if (failures.length === 0) {
      return verdict;
    }

    const [failure] = failures;

    if (verdict === undefined) {
      throw failure;
    }

    const { explainHookFailure } = await import("#metalbrain/claude/hooks");

    return addFailure(verdict, explainHookFailure(failure));
  }

  if (tool === "Agent" || tool === "Task") {
    const {
      guardDispatch,
    } = await import("#metalbrain/claude/checks/operations/guardDispatch.ts");

    return guardDispatch(host, payload);
  }

  if (tool !== "SendMessage") {
    return;
  }

  const {
    guardResume,
  } = await import("#metalbrain/claude/checks/operations/guardResume.ts");

  return guardResume(host, payload);
}
