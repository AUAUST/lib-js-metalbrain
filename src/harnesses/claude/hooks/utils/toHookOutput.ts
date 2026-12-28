import type { HookEvent } from "#harnesses/claude/types";
import type { HookReply } from "#hooks";

/**
 * The Claude Code hook output answering `event` with `reply`.
 *
 * @throws {Error} When `reply` denies an event Claude Code takes no denial for.
 */
export function toHookOutput(
  reply: HookReply,
  event: HookEvent,
): Readonly<Record<string, unknown>> {
  if (reply.decision === "notice") {
    return { systemMessage: reply.notice };
  }

  if (reply.decision === "context") {
    return {
      ...(reply.notify === true ? { systemMessage: reply.context } : {}),
      hookSpecificOutput: {
        hookEventName: event,
        additionalContext: reply.context,
      },
    };
  }

  if (event === "PreToolUse") {
    return {
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: reply.reason,
      },
    };
  }

  if (event === "Stop" || event === "SubagentStop") {
    return { decision: "block", reason: reply.reason };
  }

  throw new Error(
    `metalbrain renders no Claude Code ${event} denial: ${reply.reason}`,
  );
}
