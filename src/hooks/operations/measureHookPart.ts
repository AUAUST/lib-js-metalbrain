import { hookMeasurePrefix } from "#hooks/constants";
import { readHookUsage } from "#hooks/operations/readHookUsage.ts";
import type { HookSpan } from "#hooks/types";

/**
 * Runs `run`, its time counted as `part`'s in the hook call it belongs to.
 */
export async function measureHookPart<Result>(
  part: Extract<HookSpan["part"], "config" | "host">,
  run: () => Result | Promise<Result>,
): Promise<Result> {
  const start = performance.now();

  const usage = readHookUsage();

  try {
    return await run();
  } finally {
    performance.measure(`${hookMeasurePrefix}${part}`, {
      start,
      detail: { start: usage, end: readHookUsage() },
    });
  }
}
