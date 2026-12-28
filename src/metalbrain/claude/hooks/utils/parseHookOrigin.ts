import { isPathSegment } from "#metalbrain/claude/hooks/utils/isPathSegment.ts";
import { isRecord, isText, mainAgent, type HookCall } from "#metalbrain/hooks";

/**
 * The agent and tool call a Claude Code hook payload comes from, `undefined`
 * when it names no session or agent a file can be named after.
 */
export function parseHookOrigin(payload: unknown):
  | {
      readonly session: string;
      readonly agent: string;
      readonly role?: string;
      readonly call: Pick<HookCall, "tool" | "toolUse" | "transcript">;
    }
  | undefined {
  if (!isRecord(payload)) {
    return;
  }

  const {
    session_id: session,
    agent_id: agent = mainAgent,
    agent_type: role,
    tool_name: tool,
    tool_use_id: toolUse,
    transcript_path: transcript,
  } = payload;

  if (!isPathSegment(session) || !isPathSegment(agent)) {
    return;
  }

  return {
    session,
    agent,
    ...(isText(role) ? { role } : {}),
    call: {
      ...(isText(tool) ? { tool } : {}),
      ...(isText(toolUse) ? { toolUse } : {}),
      ...(isText(transcript) ? { transcript } : {}),
    },
  };
}
