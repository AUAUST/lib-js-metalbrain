import {
  argument,
  command,
  option,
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

  return command({
    name: "backlog",
    description: "Manage the backlog's categories and entries.",
    annotations: [
      helpNotes({
        consider: "To keep findings and deferred work no issue tracks, for later sessions to take up.",
      }),
    ],
    subcommands: [
      async () => {
        const {
          createCategoryCommands,
        } = await import("#bin/metalbrain/backlog/categories.ts");

        return createCategoryCommands(host).categories;
      },
      async () => {
        const {
          createListCommand,
        } = await import("#bin/metalbrain/backlog/entries.ts");

        return createListCommand(host);
      },
      search,
      command({
        name: "show",
        description: "Print backlog entries in full.",
        arguments: [
          argument({
            name: "ids",
            description: "the entries' IDs",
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
        parse(ids, _invocation) {
          return [ids, "backlog"];
        },
      }),
      tap,
      async () => {
        const {
          createWaitCommands,
        } = await import("#bin/metalbrain/backlog/waits.ts");

        return createWaitCommands(host).wait;
      },
      async () => {
        const {
          createWaitCommands,
        } = await import("#bin/metalbrain/backlog/waits.ts");

        return createWaitCommands(host).unwait;
      },
      async () => {
        const {
          createWaitCommands,
        } = await import("#bin/metalbrain/backlog/waits.ts");

        return createWaitCommands(host).questions;
      },
      async () => {
        const {
          createRelationCommands,
        } = await import("#bin/metalbrain/backlog/relations.ts");

        return createRelationCommands(host).relate;
      },
      async () => {
        const {
          createRelationCommands,
        } = await import("#bin/metalbrain/backlog/relations.ts");

        return createRelationCommands(host).unrelate;
      },
      merge,
      async () => {
        const {
          createCategoryCommands,
        } = await import("#bin/metalbrain/backlog/categories.ts");

        return createCategoryCommands(host).create;
      },
      async () => {
        const {
          createAddCommand,
        } = await import("#bin/metalbrain/backlog/entries.ts");

        return createAddCommand(host);
      },
      async () => {
        const {
          createUpdateCommand,
        } = await import("#bin/metalbrain/backlog/entries.ts");

        return createUpdateCommand(host);
      },
      command({
        name: "move",
        description: "Move a backlog entry to another category, keeping its ID; deletes a category left empty.",
        arguments: [argument({ name: "id", description: "the entry's ID" })],
        options: [
          option({
            name: "category",
            type: "string",
            placeholder: "name",
            description: "an existing category's name",
            required: true,
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/backlog/actions/move.ts");

          return run.bind(undefined, host);
        },
        parse(id, { category }, _invocation) {
          return [id, category];
        },
      }),
      command({
        name: "relocate",
        description: "Rewrite the backlog sites under a moved file or directory to its new path.",
        arguments: [
          argument({
            name: "old",
            description: "the file's or directory's former path from the project root",
          }),
          argument({
            name: "new",
            description: "its new path from the project root",
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/backlog/actions/relocate.ts");

          return run.bind(undefined, host);
        },
      }),
      command({
        name: "close",
        description: "Remove backlog entries, none when an ID is unknown; deletes a category left empty.",
        arguments: [
          argument({
            name: "ids",
            description: "the entries' IDs",
            variadic: true,
            separator: ",",
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/actions/close.ts");

          return run.bind(undefined, host);
        },
        parse(ids, _invocation) {
          return [ids, "backlog"];
        },
      }),
    ],
  });
}
