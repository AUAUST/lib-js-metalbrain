import { contextEvents } from "#metalbrain/claude/hooks/constants";
import { explainHookFailure } from "#metalbrain/claude/hooks/operations/explainHookFailure.ts";
import type { FailOpenOutput } from "#metalbrain/claude/types";

/**
 * The Claude Code hook output failing open on `error` for the hook command line
 * `command`: the failure as `systemMessage`, also as `additionalContext` when
 * `command` names an event accepting it.
 */
export function toFailOpenOutput(
  command: readonly string[],
  error: unknown,
): FailOpenOutput {
  const message = `${command.join(" ")}: ${explainHookFailure(error)}`;

  const event = command.find((word) => {
    return contextEvents.includes(word);
  });

  return {
    systemMessage: message,
    ...(event === undefined
      ? {}
      : {
          hookSpecificOutput: {
            hookEventName: event,
            additionalContext: message,
          },
        }),
  };
}
