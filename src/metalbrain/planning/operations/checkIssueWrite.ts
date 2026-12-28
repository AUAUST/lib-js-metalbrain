import {
  checkGithubCommand,
  measureGithubCommand,
} from "#metalbrain/planning/issues/contract";
import { findWordCapVerdict } from "#metalbrain/runtimes";
import type { HookEvents, HookVerdict } from "#metalbrain/hooks";
import type { PlanningAnswerHost } from "#metalbrain/planning/ports";

/**
 * Denies a command for what the issue gate finds in its `gh` calls, else judges
 * the text it writes against the word caps.
 */
export async function checkIssueWrite(
  host: PlanningAnswerHost,
  { command, directory }: HookEvents["command"]["moment"],
): Promise<HookVerdict | undefined> {
  const { loadPlanning } = await host.loadBriefHost(directory);

  const planning = await loadPlanning();

  const reason = await checkGithubCommand(
    planning,
    command,
    directory,
    await host.loadCitations(directory),
  );

  if (reason !== undefined) {
    return { decision: "deny", reason };
  }

  const { wordCaps } = planning;

  return findWordCapVerdict(
    await measureGithubCommand(command, directory, wordCaps),
    wordCaps.mode,
  );
}
