import { validateBashPayload } from "#metalbrain/claude/checks/operations/validateBashPayload.ts";
import { findShellTrap, type BinaryTrap } from "#metalbrain/runtimes";
import type { HookVerdict } from "#metalbrain/hooks";

/**
 * PreToolUse on Bash: denies a command falling into a zsh or macOS shell trap,
 * running `npx`, `npm` or a binary `traps` refuse so, passing `metalbrain`
 * an argument the shell expands, or signalling processes beyond one PID,
 * giving its fix.
 */
export async function guardShell(
  traps: readonly BinaryTrap[],
  payload: unknown,
): Promise<HookVerdict | undefined> {
  const { command } = validateBashPayload(payload);

  const binaryTraps = await Promise.all(traps.map((trap) => trap.load()));

  const trap = findShellTrap(command, binaryTraps);

  return trap === undefined ? undefined : { decision: "deny", reason: trap };
}
