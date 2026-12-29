import { join } from "node:path";

import { object, string } from "valibot";

import { statsDirectory, type HookContext, type HookVerdict } from "#hooks";
import { checkAgentResume, validateHookPayload } from "#runtimes";
import type { ClaudeHost } from "#harnesses/claude/ports";

const payloadSchema = object({
  session_id: string(),
  tool_input: object({
    to: string(),
  }),
});

/**
 * PreToolUse on SendMessage: denies resuming a subagent past its
 * thoroughness ceiling.
 */
export async function guardResume(
  host: ClaudeHost,
  payload: unknown,
  { root }: HookContext,
): Promise<HookVerdict | undefined> {
  const {
    session_id: session,
    tool_input: { to: recipient },
  } = validateHookPayload(payloadSchema, payload, "Claude Code");

  const project = await host.loadProject(root);

  const reason = await checkAgentResume(
    {
      directory: join(root, statsDirectory, session),
      instructions: await project.loadInstructions(),
    },
    recipient,
  );

  return reason === undefined ? undefined : { decision: "deny", reason };
}
