import {
  command,
  commandMount,
  type CommandDeclaration,
} from "@auaust/extendo";
import { helpNotes } from "@auaust/extendo/help";

import { createLogCommands } from "#bin/metalbrain/logs";
import type { CommandHost } from "#metalbrain/commands";

/**
 * Declares the backlog's commands, whose actions ask `host` once they run.
 */
export function createBacklog(host: CommandHost): CommandDeclaration {
  const { search, merge, tap } = createLogCommands(host);

  function mount(
    name: string,
    loadModule: () => Promise<{
      default(host: CommandHost): CommandDeclaration;
    }>,
  ) {
    return commandMount({
      name,
      origin: `#bin/metalbrain/backlog/${name}.ts`,
      async load() {
        const { default: declare } = await loadModule();

        return declare(host);
      },
    });
  }

  return command({
    name: "backlog",
    description: "Manage the backlog's categories and entries.",
    annotations: [
      helpNotes({
        consider: "To keep findings and deferred work no issue tracks, for later sessions to take up.",
      }),
    ],
    subcommands: [
      mount("categories", () => {
        return import("#bin/metalbrain/backlog/categories.ts");
      }),
      mount("list", () => {
        return import("#bin/metalbrain/backlog/list.ts");
      }),
      search,
      mount("show", () => {
        return import("#bin/metalbrain/backlog/show.ts");
      }),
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
      mount("update", () => {
        return import("#bin/metalbrain/backlog/update.ts");
      }),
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
