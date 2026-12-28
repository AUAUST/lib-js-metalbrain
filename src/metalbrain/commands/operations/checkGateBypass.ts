import { explainUnreadableShell } from "#foundation/shell";
import type { HookGuards } from "#metalbrain/config";

/**
 * Why `command` may not run: it bypasses the commit gate, by the host's
 * `findGateBypass`, or is not valid shell.
 */
export async function checkGateBypass(
  { findGateBypass }: HookGuards,
  command: string,
): Promise<string | undefined> {
  let bypass;

  try {
    bypass = await findGateBypass?.(command);
  } catch (error) {
    const unreadable = explainUnreadableShell(error);

    if (unreadable === undefined) {
      throw error;
    }

    return unreadable;
  }

  return bypass === undefined
    ? undefined
    : `agent commits go through the gate; fix what it reports instead of skipping it (${bypass})`;
}
