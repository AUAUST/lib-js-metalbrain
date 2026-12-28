import { createHookCommand } from "#harnesses/claude/utils/createHookCommand.ts";
import type { HookDefinition } from "#harnesses/claude/types";
import type { HookRoots } from "#runtimes";

export function matchesHookEntry(
  entry: {
    readonly command?: string | undefined;
    readonly if?: string | undefined;
    readonly onFailure?: string | undefined;
    readonly async?: boolean | undefined;
  },
  hook: HookDefinition,
  roots: HookRoots,
): boolean {
  return (
    entry.command === createHookCommand(hook.args, roots, hook.program) &&
    entry.if === undefined &&
    entry.onFailure === undefined &&
    entry.async === hook.async
  );
}
