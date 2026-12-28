import { statsDirectory } from "#metalbrain/hooks/constants";
import {
  handoffsDirectory,
  reportsDirectory,
  wordCapsFileName,
} from "#metalbrain/instructions/constants";
import { recordFiles } from "#metalbrain/kinds/constants";
import { locateGithubSnapshot } from "#metalbrain/planning";
import { issueDraftsDirectory } from "#metalbrain/planning/constants";
import { metalbrainStateDirectory } from "#metalbrain/workspace/constants";
import type { ownLocalFiles } from "#metalbrain/commands/constants";
import type { MetalbrainFile } from "#metalbrain/hosting/types";

const committed = {
  generated: false,
  committed: true,
  appendOnly: false,
  formatted: true,
  local: false,
};

function describeLocalFile(
  name: string,
  directory: (typeof ownLocalFiles)[number],
): MetalbrainFile {
  return {
    ...committed,
    name,
    globs: [directory],
    committed: false,
    local: true,
  };
}

/**
 * The files metalbrain keeps in a project beside its instruction files, whether
 * a given project has them or not. Its generated rules, which depend on the
 * project, are those `listGeneratedRules` answers.
 */
export function listFiles(): readonly MetalbrainFile[] {
  return [
    {
      ...committed,
      name: "records",
      globs: recordFiles,
      appendOnly: true,
      formatted: false,
    },
    {
      ...committed,
      name: "word-caps",
      globs: [`${metalbrainStateDirectory}/${wordCapsFileName}`],
    },
    {
      ...committed,
      name: "github-snapshot",
      globs: [
        locateGithubSnapshot({ stateDirectory: metalbrainStateDirectory }),
      ],
      generated: true,
    },
    {
      ...committed,
      name: "agent-stats",
      globs: [`${statsDirectory}/`],
      committed: false,
      formatted: false,
    },
    describeLocalFile("issue-drafts", issueDraftsDirectory),
    describeLocalFile("handoffs", handoffsDirectory),
    describeLocalFile("reports", reportsDirectory),
  ];
}
