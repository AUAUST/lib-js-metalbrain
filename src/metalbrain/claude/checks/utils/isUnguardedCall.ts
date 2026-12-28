import { holdsTrapWord } from "#metalbrain/claude/checks/utils/holdsTrapWord.ts";
import { readCommandNeeds } from "#metalbrain/claude/checks/utils/readCommandNeeds.ts";
import { isRecord, isText } from "#metalbrain/hooks";
import type { HookConditions } from "#metalbrain/runtimes";

/**
 * Whether a PreToolUse payload is surely a main session's shell command no guard
 * of metalbrain nor, by `trapWords`, of its host applies to.
 */
export function isUnguardedCall(
  payload: unknown,
  { trapWords }: Partial<HookConditions>,
): boolean {
  if (
    trapWords === undefined ||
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

  if (!isText(command)) {
    return false;
  }

  const { git, issues, traps } = readCommandNeeds(command);

  return !git && !issues && !traps && !holdsTrapWord(command, trapWords);
}
