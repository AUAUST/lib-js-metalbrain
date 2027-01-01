import { statsDirectory } from "#hooks/constants";
import {
  handoffsDirectory,
  reportsDirectory,
  wordCapsFileName,
} from "#instructions/constants";
import { metalbrainStateDirectory } from "#project/workspace/constants";
import { locateGithubSnapshot } from "#tools/github";
import { issueDraftsDirectory } from "#tools/planning/reads/constants";
import { scratchpadFile } from "#tools/records/backlog/constants";
import { recordFiles } from "#tools/records/kinds/constants";
import type { MetalbrainFile } from "#workflows/hosting/types";

/**
 * The files metalbrain keeps in a project beside its instruction files, whether
 * a given project has them or not. Its generated rules, which depend on the
 * project, are those `listGeneratedRules` answers.
 */
export function listFiles(): Promise<readonly MetalbrainFile[]> {
  return Promise.resolve([
    {
      name: "records",
      globs: recordFiles,
      local: false,
      recordsCheckOnly: true,
    },
    {
      name: "scratchpad",
      globs: [scratchpadFile],
      local: false,
      recordsCheckOnly: true,
    },
    {
      name: "word-caps",
      globs: [`${metalbrainStateDirectory}/${wordCapsFileName}`],
      local: false,
      recordsCheckOnly: false,
    },
    {
      name: "github-snapshot",
      globs: [
        locateGithubSnapshot({ stateDirectory: metalbrainStateDirectory }),
      ],
      local: false,
      recordsCheckOnly: false,
    },
    {
      name: "agent-stats",
      globs: [`${statsDirectory}/`],
      local: false,
      recordsCheckOnly: false,
    },
    {
      name: "issue-drafts",
      globs: [issueDraftsDirectory],
      local: true,
      recordsCheckOnly: false,
    },
    {
      name: "handoffs",
      globs: [handoffsDirectory],
      local: true,
      recordsCheckOnly: false,
    },
    {
      name: "reports",
      globs: [reportsDirectory],
      local: true,
      recordsCheckOnly: false,
    },
  ]);
}
