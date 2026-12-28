import { meetsCondition, type HookEvents } from "#metalbrain/hooks";
import { findShellTrap } from "#metalbrain/runtimes/operations/findShellTrap.ts";
import type { BinaryTrap } from "#metalbrain/runtimes/ports";

/**
 * The trap a command falls into, with its fix: metalbrain's own on a command
 * matching `pattern`, or one `listTraps` gives, asked for on a command holding
 * one of `words` or, without them, on every one. `fail` receives what kept
 * those from being tried.
 */
export async function checkShellTraps(
  moment: HookEvents["command"]["moment"],
  {
    pattern,
    words,
    listTraps,
    fail,
  }: {
    readonly pattern: string;
    readonly words: readonly string[] | undefined;
    listTraps(): Promise<readonly BinaryTrap[]>;
    fail(error: unknown): void;
  },
): Promise<string | undefined> {
  const { command } = moment;

  function meets(when: HookEvents["command"]["when"]): boolean {
    return meetsCondition("command", moment, when);
  }

  async function listHeldTraps() {
    if (words !== undefined && !meets({ words })) {
      return [];
    }

    const traps = await listTraps();

    return traps.filter((trap) => meets({ words: trap.words }));
  }

  const traps = await listHeldTraps().catch((error: unknown) => {
    fail(error);

    return [];
  });

  if (traps.length === 0 && !meets({ pattern })) {
    return;
  }

  const finders = await Promise.all(traps.map((trap) => trap.load())).catch(
    (error: unknown) => {
      fail(error);

      return [];
    },
  );

  try {
    return findShellTrap(command, finders);
  } catch (error) {
    fail(error);

    return findShellTrap(command);
  }
}
