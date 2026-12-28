import { join } from "node:path";

import { object, optional, string } from "valibot";

import { reconcileClaudeRuns } from "#metalbrain/claude/operations/reconcileClaudeRuns.ts";
import { recordClaudeRun } from "#metalbrain/claude/operations/recordClaudeRun.ts";
import { mainAgent, statsDirectory, type HookContext } from "#metalbrain/hooks";
import { createIssueParser, validateHookPayload } from "#metalbrain/runtimes";
import type { ClaudeHost } from "#metalbrain/claude/ports";

const payloadSchema = object({
  session_id: string(),
  transcript_path: string(),
  agent_id: optional(string()),
  agent_type: optional(string()),
  agent_transcript_path: optional(string()),
});

/**
 * Stop and SubagentStop: records the stopped agent's run under the agent stats,
 * and on the main agent's stop, the session's runs that ended without a stop.
 *
 * @throws {Error} Once recorded, when a run lacks its issue or thoroughness.
 */
export async function recordRun(
  host: ClaudeHost,
  payload: unknown,
  { root }: HookContext,
): Promise<void> {
  const {
    session_id: session,
    transcript_path: transcript,
    agent_id: agent = mainAgent,
    agent_type: role = mainAgent,
    agent_transcript_path: agentTranscript = transcript,
  } = validateHookPayload(payloadSchema, payload, "Claude Code");

  const directory = join(root, statsDirectory);

  const [references, isBacklogEntry] = await Promise.all([
    host.loadReferences(root),
    host.loadBacklogEntryCheck(),
  ]);

  const parseIssue = createIssueParser(references);

  const omissions: string[] = [];

  function warn(message: string) {
    omissions.push(message);
  }

  await recordClaudeRun(
    directory,
    {
      runtime: "claude",
      session,
      agent,
      role,
    },
    agentTranscript,
    {
      parseIssue,
      isBacklogEntry,
      warn,
    },
  );

  if (agent === mainAgent) {
    await reconcileClaudeRuns(directory, [session], {
      parseIssue,
      isBacklogEntry,
      warn,
    });
  }

  if (omissions.length > 0) {
    throw new Error(omissions.join("\n"));
  }
}
