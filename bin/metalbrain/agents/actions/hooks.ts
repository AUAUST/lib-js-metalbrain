import { join } from "node:path";

import { getRunContext } from "@auaust/extendo";

import { readClaudeHookDurations } from "#metalbrain/claude";
import { claudeSessionVariable } from "#metalbrain/claude/constants";
import { readHookCalls, resolveMainWorktree } from "#metalbrain/hooks";
import {
  formatHookCalls,
  formatHookCauses,
  listAgentSessions,
} from "#metalbrain/runtimes";
import type { CommandHost } from "#metalbrain/commands";

const slowestCount = 20;

export default async function (
  host: CommandHost,
  requested: string | undefined,
  { all }: { all: boolean },
): Promise<void> {
  if (all && requested !== undefined) {
    throw new Error("--all reports every session: name none");
  }

  const { reporter } = getRunContext();

  const project = await host.loadProject(
    await resolveMainWorktree(process.cwd()),
  );

  const directory = await project.loadStatsDirectory();

  const sessions = await listAgentSessions(directory);

  const recorded = await Promise.all(
    sessions.map(async (session) => {
      const calls = await readHookCalls(join(directory, session));

      return calls.map((call) => {
        return { ...call, session };
      });
    }),
  );

  const calls = recorded
    .flat()
    .toSorted((left, right) => left.start.localeCompare(right.start));

  if (all) {
    if (calls.length === 0) {
      throw new Error("No hook call recorded");
    }

    const slowest = calls
      .toSorted((left, right) => right.total - left.total)
      .slice(0, slowestCount);

    const outside = await readClaudeHookDurations(slowest);

    reporter.log(
      `Every session\n\n${formatHookCauses(calls)}\n\nSlowest calls\n\n${formatHookCalls(slowest, outside)}`,
    );

    return;
  }

  const session = (
    requested ?? process.env[claudeSessionVariable] ?? calls.at(-1)?.session
  );

  const selected = calls.filter((call) => call.session === session);

  if (session === undefined || selected.length === 0) {
    throw new Error(
      session === undefined
        ? "No hook call recorded"
        : `No hook call recorded for session ${session}`,
    );
  }

  const outside = await readClaudeHookDurations(selected);

  reporter.log(`Session ${session}\n\n${formatHookCalls(selected, outside)}`);
}
