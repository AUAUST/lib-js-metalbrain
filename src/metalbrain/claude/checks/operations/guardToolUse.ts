import { looseObject, optional, parse, string } from "valibot";

import {
  commandPathPrefix,
  trappedPrograms,
} from "#metalbrain/runtimes/constants";
import type { ClaudeHost } from "#metalbrain/claude/ports";
import type { HookContext } from "#metalbrain/hooks";
import type { BinaryTrap, HookVerdict } from "#metalbrain/runtimes";

const payloadSchema = looseObject({
  cwd: string(),
  tool_name: string(),
  agent_id: optional(string()),
  agent_type: optional(string()),
  tool_input: looseObject({
    command: optional(string()),
  }),
});

function holdsTrapWord(binaryTraps: readonly BinaryTrap[], command: string) {
  const words = [
    ...trappedPrograms,
    ...binaryTraps.flatMap((trap) => trap.words),
  ];

  const alternatives = words.map((word) => RegExp.escape(word)).join("|");
  const prefix = RegExp.escape(commandPathPrefix);

  return (
    new RegExp(String.raw`(?<![\w.-])(?:${alternatives})(?![\w./-])`).test(
      command,
    ) || new RegExp(`(?<![^\\s;&|()\`])${prefix}`).test(command)
  );
}

/**
 * Runs the guards a shell command needs, each apart, `skip` receiving what
 * kept one from running.
 */
async function guardBash(
  host: ClaudeHost,
  payload: unknown,
  { cwd, command }: { readonly cwd: string; readonly command: string },
  skip: (error: unknown) => undefined,
): Promise<HookVerdict | undefined> {
  const namesGit = /\bgit\b/.test(command);
  const namesIssues = /\bgh\b/.test(command) && /issue/i.test(command);

  if (namesGit) {
    const {
      guardGit,
    } = await import("#metalbrain/claude/checks/operations/guardGit.ts");

    const verdict = await guardGit(host, payload).catch(skip);

    if (verdict !== undefined) {
      return verdict;
    }
  }

  async function listHostTraps() {
    const { listBinaryTraps } = await host.loadGuards(cwd);

    return listBinaryTraps?.();
  }

  const traps = (await listHostTraps().catch(skip)) ?? [];

  const isTrapped = holdsTrapWord(traps, command);

  if (namesGit || namesIssues || isTrapped) {
    const {
      guardShell,
    } = await import("#metalbrain/claude/checks/operations/guardShell.ts");

    const verdict = await guardShell(isTrapped ? traps : [], payload).catch(
      (error: unknown) => {
        skip(error);

        return guardShell([], payload);
      },
    );

    if (verdict !== undefined) {
      return verdict;
    }
  }

  if (!namesIssues) {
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
 * PreToolUse on Bash, Agent, Task and SendMessage: runs the guards the tool call
 * needs, loading each only then, and returns the first denial or notice. Opens
 * each shell call an agent's run may make, to tell the files it changes.
 *
 * @throws What kept a guard from running, once the others let the call through.
 */
export async function guardToolUse(
  host: ClaudeHost,
  payload: unknown,
  { root }: HookContext,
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
