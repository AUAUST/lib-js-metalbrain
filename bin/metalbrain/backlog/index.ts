import {
  command,
  commandMount,
  type CommandDeclaration,
} from "@auaust/extendo";
import { helpNotes } from "@auaust/extendo/help";

import {
  createLogCommands,
  readAliases,
  updateAliases,
} from "#bin/metalbrain/logs";
import { backlog } from "#tools/records/backlog/constants";
import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

/**
 * Declares the command group of the work log `kind`, whose actions ask `host`
 * once they run; `consider` tells when to use it.
 */
export function defineWorkLog(
  host: CommandHost,
  kind: WorkLogKind,
  consider?: string,
): CommandDeclaration {
  const { search, merge, tap } = createLogCommands(host);

  function mount(
    name: string,
    loadModule: () => Promise<{
      default(host: CommandHost, kind: WorkLogKind): CommandDeclaration;
    }>,
    aliases: readonly string[] = [],
  ) {
    return commandMount({
      name,
      aliases,
      origin: `#bin/metalbrain/backlog/${name}.ts`,
      async load() {
        const { default: declare } = await loadModule();

        return declare(host, kind);
      },
    });
  }

  return command({
    name: kind.name,
    description: kind.purpose,
    annotations: consider === undefined ? [] : [helpNotes({ consider })],
    subcommands: [
      mount("categories", () => {
        return import("#bin/metalbrain/backlog/categories.ts");
      }),
      mount("list", () => {
        return import("#bin/metalbrain/backlog/list.ts");
      }),
      search,
      mount(
        "show",
        () => {
          return import("#bin/metalbrain/backlog/show.ts");
        },
        readAliases,
      ),
      tap,
      mount("wait", () => {
        return import("#bin/metalbrain/backlog/wait.ts");
      }),
      mount("unwait", () => {
        return import("#bin/metalbrain/backlog/unwait.ts");
      }),
      mount("questions", () => {
        return import("#bin/metalbrain/backlog/questions.ts");
      }),
      mount("relate", () => {
        return import("#bin/metalbrain/backlog/relate.ts");
      }),
      mount("unrelate", () => {
        return import("#bin/metalbrain/backlog/unrelate.ts");
      }),
      merge,
      mount("create", () => {
        return import("#bin/metalbrain/backlog/create.ts");
      }),
      mount("add", () => {
        return import("#bin/metalbrain/backlog/add.ts");
      }),
      mount(
        "update",
        () => {
          return import("#bin/metalbrain/backlog/update.ts");
        },
        updateAliases,
      ),
      mount("move", () => {
        return import("#bin/metalbrain/backlog/move.ts");
      }),
      mount("relocate", () => {
        return import("#bin/metalbrain/backlog/relocate.ts");
      }),
      mount("close", () => {
        return import("#bin/metalbrain/backlog/close.ts");
      }),
    ],
  });
}

/**
 * Declares the backlog's commands.
 */
export function createBacklog(host: CommandHost): CommandDeclaration {
  return defineWorkLog(
    host,
    backlog,
    "To keep findings and deferred work no issue tracks, for later sessions to take up.",
  );
}
