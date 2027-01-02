import { command, type CommandDeclaration } from "@auaust/extendo";

import { createIssue } from "#bin/metalbrain/planning/issue";
import { createWalk } from "#bin/metalbrain/planning/walk";
import type { CommandHost } from "#workflows/commands";

/**
 * Declares the commands drafting, publishing and walking issues, whose actions
 * ask `host` once they run.
 */
export function createPlanning(host: CommandHost): CommandDeclaration {
  return command({
    name: "planning",
    description: "Read, search, comment on, draft, publish, close or walk any GitHub issue, planned or not.",
    subcommands: [createIssue(host), createWalk(host)],
  });
}
