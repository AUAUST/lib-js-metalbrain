import { matchesHookEntry } from "#harnesses/claude/utils/matchesHookEntry.ts";
import type { HookDefinition } from "#harnesses/claude/types";
import type { readHookGroups } from "#harnesses/claude/utils/readHookGroups.ts";
import type { HookRoots } from "#runtimes";

/**
 * Whether the hook groups hold `hook` as sync writes it.
 */
export function hasHook(
  groups: ReturnType<typeof readHookGroups>,
  hook: HookDefinition,
  roots: HookRoots,
): boolean {
  return groups[hook.event]?.some((group) => {
    return (
      group.matcher === hook.matcher &&
      group.hooks?.some((entry) => matchesHookEntry(entry, hook, roots))
    );
  });
}
