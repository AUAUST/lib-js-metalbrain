import {
  argument,
  command,
  option,
  type CommandDeclaration,
  type CommandPath,
} from "@auaust/extendo";
import { isString } from "@auaust/toolkit";

import { createAgents } from "#bin/metalbrain/agents";
import { createBacklog } from "#bin/metalbrain/backlog";
import { createGithub } from "#bin/metalbrain/github";
import { createGuide } from "#bin/metalbrain/guide";
import {
  createLogCommands,
  defineLogGroup,
  readAliases,
} from "#bin/metalbrain/logs";
import { createMove } from "#bin/metalbrain/move.ts";
import { createPlanning } from "#bin/metalbrain/planning";
import { createScratch } from "#bin/metalbrain/scratch";
import { logKinds } from "#tools/records/logs/constants";
import type { CommandHost } from "#workflows/commands";

/**
 * Lists the commands apart from the hooks, whose actions ask `host` once they run.
 */
export function listBuiltins(host: CommandHost): readonly CommandDeclaration[] {
  return [
    command({
      name: "sync",
      description: "Write and check the agent files the project's config calls for, failing on violations, and report what it lacks.",
      options: [
        option({
          name: "check",
          type: "boolean",
          description: "write nothing, and fail on outdated files too, naming them",
          default: false,
        }),
        option({
          name: "settings",
          type: "boolean",
          description: "create .claude/settings.json when it is missing",
          default: false,
        }),
      ],
      async action() {
        const {
          default: run,
        } = await import("#bin/metalbrain/actions/sync.ts");

        return run.bind(undefined, host);
      },
    }),
    createAgents(host),
    createPlanning(host),
    createGithub(host),
    createBacklog(host),
    createGuide(host),
    createScratch(host),
    ...logKinds.map((kind) => {
      return defineLogGroup(host, kind);
    }),
    createLogCommands(host).search,
    command({
      name: "show",
      aliases: readAliases,
      description: "Print entries of any record kind in full.",
      arguments: [
        argument({
          name: "ids",
          description: "the entries' IDs of any kinds",
          variadic: true,
          separator: ",",
        }),
      ],
      async action() {
        const {
          default: run,
        } = await import("#bin/metalbrain/actions/show.ts");

        return run.bind(undefined, host);
      },
    }),
    command({
      name: "close",
      description: "Remove entries of any record kind, none when an ID is unknown.",
      arguments: [
        argument({
          name: "ids",
          description: "the entries' IDs of any kinds",
          variadic: true,
          separator: ",",
        }),
      ],
      options: [
        async (path: CommandPath) => {
          const {
            default: listOptions,
          } = await import("#bin/metalbrain/actions/closeOptions.ts");

          return listOptions(host, path);
        },
      ],
      async action() {
        const {
          default: run,
        } = await import("#bin/metalbrain/actions/close.ts");

        return run.bind(undefined, host);
      },
      parse(ids, { event }, _invocation) {
        return [ids, isString(event) ? event : undefined];
      },
    }),
    createMove(host),
    command({
      name: "debt",
      description: "List the @debt markers of the project.",
      async action() {
        const {
          default: run,
        } = await import("#bin/metalbrain/actions/debt.ts");

        return run.bind(undefined, host);
      },
    }),
  ];
}
