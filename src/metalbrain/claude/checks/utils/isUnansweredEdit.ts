import { toHookMoment } from "#metalbrain/claude/checks/utils/toHookMoment.ts";
import { hasAnswer, isRecord, isText } from "#metalbrain/hooks";
import type { HookConditions } from "#metalbrain/runtimes";
import type { Directory } from "#types";

/**
 * Whether a PostToolUse payload is surely the edit of a file that, by the
 * conditions of `answers`, none applies to.
 */
export function isUnansweredEdit(
  payload: unknown,
  root: Directory,
  { answers }: Partial<HookConditions>,
): boolean {
  if (
    answers === undefined ||
    !isRecord(payload) ||
    !isText(payload.cwd) ||
    !isRecord(payload.tool_input)
  ) {
    return false;
  }

  const { file_path: file } = payload.tool_input;

  return (
    isText(file) &&
    !hasAnswer(
      "edit",
      { ...toHookMoment({ cwd: payload.cwd }, root), files: [file] },
      answers,
    )
  );
}
