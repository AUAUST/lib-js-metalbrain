import { isFiniteNumber } from "#metalbrain/hooks/utils/isFiniteNumber.ts";
import { isRecord } from "#metalbrain/hooks/utils/isRecord.ts";
import { isText } from "#metalbrain/hooks/utils/isText.ts";
import type { HookCall } from "#metalbrain/hooks/types";

function isHookCall(value: unknown): value is HookCall {
  return (
    isRecord(value) &&
    isText(value.start) &&
    isText(value.event) &&
    isFiniteNumber(value.total) &&
    isFiniteNumber(value.cpu) &&
    isFiniteNumber(value.idle) &&
    isFiniteNumber(value.load) &&
    isRecord(value.parts) &&
    Array.isArray(value.externals)
  );
}

/**
 * The hook call `line` records, `undefined` when it holds none.
 */
export function parseHookCall(line: string): HookCall | undefined {
  try {
    const value: unknown = JSON.parse(line);

    return isHookCall(value) ? value : undefined;
  } catch {
    return;
  }
}
