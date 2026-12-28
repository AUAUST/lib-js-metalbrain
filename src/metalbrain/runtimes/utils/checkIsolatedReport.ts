import { normalize } from "node:path";

import { reportsDirectory } from "#metalbrain/instructions/constants";
import { readBriefLines } from "#metalbrain/runtimes/utils/readBriefLines.ts";

/**
 * Why an agent working in a worktree could not share the report `brief` asks
 * for, or `undefined` when it could.
 */
export function checkIsolatedReport(brief: string): string | undefined {
  const unshared = readBriefLines(brief, "Report").find((path) => {
    return !normalize(path).startsWith(reportsDirectory);
  });

  return unshared === undefined
    ? undefined
    : `write the line \`Report: ${unshared}\` as \`Report: ${reportsDirectory}<name>.md\`, relative: an agent in a worktree writes only there, and its reports under \`${reportsDirectory}\` are copied to the same path here`;
}
