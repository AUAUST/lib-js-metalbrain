import { toHookMoment } from "#metalbrain/claude/checks/utils/toHookMoment.ts";
import { hasAnswer, isRecord, isText } from "#metalbrain/hooks";
import type { HookConditions } from "#metalbrain/runtimes";
import type { Directory } from "#types";

/**
 * Whether a PreToolUse payload is surely a main session's shell command that, by
 * the conditions of `answers`, none applies to.
 */
export function isUnguardedCall(
  payload: unknown,
  root: Directory,
  { answers }: Partial<HookConditions>,
): boolean {
  if (
    answers === undefined ||
    !isRecord(payload) ||
    payload.tool_name !== "Bash" ||
    payload.agent_id !== undefined ||
    payload.agent_type !== undefined ||
    !isText(payload.cwd) ||
    !isRecord(payload.tool_input)
  ) {
    return false;
  }

  const { command } = payload.tool_input;

  return (
    isText(command) &&
    !hasAnswer(
      "command",
      { ...toHookMoment({ cwd: payload.cwd }, root), command },
      answers,
    )
  );
}
