import { isRecord, isText } from "#metalbrain/hooks";
import type { HookConditions } from "#metalbrain/runtimes";

/**
 * Whether a PostToolUse payload's shell output holds within `outputLimit`; never
 * when the payload lacks the expected shape, or without `outputLimit`.
 */
export function isShortOutput(
  payload: unknown,
  { outputLimit }: Partial<HookConditions>,
): boolean {
  if (
    outputLimit === undefined ||
    !isRecord(payload) ||
    !isRecord(payload.tool_response)
  ) {
    return false;
  }

  const { stdout = "", stderr = "" } = payload.tool_response;

  return (
    isText(stdout) &&
    isText(stderr) &&
    stdout.length + stderr.length <= outputLimit
  );
}
