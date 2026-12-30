import { boolean, looseObject, optional, parse, string } from "valibot";

import { findCommandShell } from "#harnesses/claude/checks/operations/findCommandShell.ts";
import { raiseClaudeEvent } from "#harnesses/claude/checks/operations/raiseClaudeEvent.ts";
import { mayCommit } from "#harnesses/claude/checks/utils/mayCommit.ts";
import { toHookMoment } from "#harnesses/claude/checks/utils/toHookMoment.ts";
import { measureHookAnswer, type HookContext, type HookVerdict } from "#hooks";
import type { ClaudeHost } from "#harnesses/claude/ports";
import type { HookConditions } from "#runtimes";

const payloadSchema = looseObject({
  session_id: optional(string()),
  cwd: string(),
  tool_name: string(),
  agent_id: optional(string()),
  agent_type: optional(string()),
  tool_input: looseObject({
    command: optional(string(), ""),
    dangerouslyDisableSandbox: optional(boolean(), false),
    subagent_type: optional(string(), ""),
    prompt: optional(string(), ""),
    isolation: optional(string()),
  }),
});

/**
 * PreToolUse on Bash, Agent, Task and SendMessage: raises the event a shell
 * command or a dispatch is, and checks a resume. Opens each shell call an agent's
 * run may make, to tell the files it changes.
 *
 * @throws {Error} What kept a check from running, once the others let
 * the call through.
 */
export async function guardToolUse(
  host: ClaudeHost,
  payload: unknown,
  context: HookContext,
  { answers }: Partial<HookConditions> = {},
): Promise<HookVerdict | undefined> {
  const { root } = context;

  const parsed = parse(payloadSchema, payload);

  const {
    cwd,
    tool_name: tool,
    agent_id: agent,
    agent_type: role,
    tool_input: input,
  } = parsed;

  const moment = toHookMoment(parsed, root);

  async function openCall(): Promise<void> {
    const [{ openShellCall }, { parseToolPayload }] = await Promise.all([
      import("#harnesses/claude/checks/operations/openShellCall.ts"),
      import("#harnesses/claude/hooks"),
    ]);

    await openShellCall(host, root, parseToolPayload(payload), cwd);
  }

  const heldCommit = {
    name: "heldCommit",
    async check() {
      const {
        checkHeldCommit,
      } = await import("#harnesses/claude/checks/operations/checkHeldCommit.ts");

      return checkHeldCommit(host, input.command, moment);
    },
  };

  switch (tool) {
    case "Bash": {
      return raiseClaudeEvent(
        host,
        "command",
        {
          ...moment,
          command: input.command,
          shell: findCommandShell(process.env),
        },
        answers,
        {
          ...(input.dangerouslyDisableSandbox || !mayCommit(input.command)
            ? {}
            : { guard: heldCommit }),
          record: agent === undefined && role === undefined
            ? undefined
            : openCall,
        },
      );
    }

    case "Agent":
    case "Task": {
      return raiseClaudeEvent(
        host,
        "dispatch",
        {
          ...moment,
          role: input.subagent_type,
          brief: input.prompt,
          isolated: input.isolation === "worktree",
        },
        answers,
      );
    }

    case "SendMessage": {
      return measureHookAnswer(
        { name: "agentResume", owner: "core" },
        async () => {
          const {
            guardResume,
          } = await import("#harnesses/claude/checks/operations/guardResume.ts");

          return guardResume(host, payload, context);
        },
      );
    }

    default:
  }
}
