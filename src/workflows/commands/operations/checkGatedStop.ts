import {
  createGlobMatcher,
  isWithin,
  relativeWithin,
} from "#foundation/filesystem";
import { handoffsDirectory, reportsDirectory } from "#instructions/constants";
import { issueDraftsDirectory } from "#tools/planning/reads/constants";
import { listRecordFiles } from "#tools/records/kinds";
import { loadRecordKinds } from "#workflows/commands/operations/loadRecordKinds.ts";
import type { HookEvents } from "#hooks";
import type { ProjectSource } from "#workflows/commands/ports";
import type { HookGuards } from "#workflows/config";

const workingFiles = [
  handoffsDirectory,
  issueDraftsDirectory,
  reportsDirectory,
].map((directory) => `${directory}**`);

/**
 * Why the host refuses the run to stop over the files it changed in `source`'s
 * project, agents' records and working files aside, which no code reads; it is
 * not asked without any.
 */
export async function checkGatedStop(
  { checkStop }: HookGuards,
  source: Pick<ProjectSource, "loadAgents" | "loadContributedLogs" | "root">,
  { directory, run, listChangedFiles }: HookEvents["stop"]["moment"],
): Promise<string | undefined> {
  if (checkStop === undefined) {
    return;
  }

  const changed = await listChangedFiles();

  if (changed.length === 0) {
    return;
  }

  const { root } = source;

  const isAgentFile = createGlobMatcher([
    ...listRecordFiles(await loadRecordKinds(source)),
    ...workingFiles,
  ]);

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
