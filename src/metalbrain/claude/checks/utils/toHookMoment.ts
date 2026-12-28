import { mainAgent, type HookMoment } from "#metalbrain/hooks";
import type { Directory } from "#types";

/**
 * What every event carries, from the fields all of Claude Code's payloads have.
 */
export function toHookMoment(
  {
    session_id: session = "",
    agent_id: agent = mainAgent,
    agent_type: role,
    cwd: directory,
  }: {
    readonly session_id?: string | undefined;
    readonly agent_id?: string | undefined;
    readonly agent_type?: string | undefined;
    readonly cwd: Directory;
  },
  root: Directory,
): HookMoment {
  return {
    directory,
    root,
    run: {
      runtime: "claude",
      session,
      agent,
      ...(role === undefined ? {} : { role }),
    },
  };
}
