import { createGlobMatcher } from "#foundation/filesystem";
import { isWithin, relativeWithin } from "#metalbrain/files";
import {
  handoffsDirectory,
  reportsDirectory,
} from "#metalbrain/instructions/constants";
import { recordFiles } from "#metalbrain/kinds/constants";
import { issueDraftsDirectory } from "#metalbrain/planning/constants";
import type { HookGuards } from "#metalbrain/config";
import type { HookEvents } from "#metalbrain/hooks";
import type { Directory } from "#types";

/**
 * The agents' records and working files, which no code reads.
 */
const isAgentFile = createGlobMatcher([
  ...recordFiles,
  ...[handoffsDirectory, issueDraftsDirectory, reportsDirectory].map(
    (directory) => `${directory}**`,
  ),
]);

/**
 * Why the host refuses the run to stop over the files it changed in the project at
 * `root`, agents' records and working files aside; it is not asked without any.
 */
export async function checkGatedStop(
  { checkStop }: HookGuards,
  root: Directory,
  { directory, run, listChangedFiles }: HookEvents["stop"]["moment"],
): Promise<string | undefined> {
  if (checkStop === undefined) {
    return;
  }

  const changed = await listChangedFiles();

  const files = changed.filter((file) => {
    return !isWithin(root, file) || !isAgentFile(relativeWithin(root, file));
  });

  if (files.length === 0) {
    return;
  }

  const { runtime, session, agent } = run;

  return checkStop(directory, {
    runtime,
    session,
    agent,
    files,
  });
}
