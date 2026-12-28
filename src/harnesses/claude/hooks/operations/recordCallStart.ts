import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

import { resolveStartFile } from "#harnesses/claude/hooks/utils/resolveStartFile.ts";
import type { ToolPayload } from "#harnesses/claude/types";
import type { HookContext } from "#hooks";

/**
 * PreToolUse: stores the call's start time for its PostToolUse to read.
 */
export async function recordCallStart(
  payload: ToolPayload,
  { root, time }: HookContext,
): Promise<void> {
  const file = resolveStartFile(root, payload);

  await mkdir(dirname(file), { recursive: true });

  await writeFile(file, String(time));
}
