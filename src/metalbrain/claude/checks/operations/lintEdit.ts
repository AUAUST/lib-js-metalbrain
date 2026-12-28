import { looseObject, optional, string } from "valibot";

import { raiseClaudeEvent } from "#metalbrain/claude/checks/operations/raiseClaudeEvent.ts";
import { toHookMoment } from "#metalbrain/claude/checks/utils/toHookMoment.ts";
import { validateHookPayload, type HookConditions } from "#metalbrain/runtimes";
import type { ClaudeHost } from "#metalbrain/claude/ports";
import type { HookContext, HookVerdict } from "#metalbrain/hooks";

const payloadSchema = looseObject({
  session_id: optional(string()),
  agent_id: optional(string()),
  agent_type: optional(string()),
  cwd: string(),
  tool_input: looseObject({
    file_path: string(),
  }),
});

/**
 * PostToolUse on Edit, MultiEdit and Write: raises the edit of the file.
 *
 * @throws {Error} When the payload has another shape, or a check failed.
 */
export function lintEdit(
  host: ClaudeHost,
  payload: unknown,
  { root }: HookContext,
  { answers }: Partial<HookConditions> = {},
): Promise<HookVerdict | undefined> {
  const parsed = validateHookPayload(payloadSchema, payload, "Claude Code");

  return raiseClaudeEvent(
    host,
    "edit",
    { ...toHookMoment(parsed, root), files: [parsed.tool_input.file_path] },
    answers,
  );
}
