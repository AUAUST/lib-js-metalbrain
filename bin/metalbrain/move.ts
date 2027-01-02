import {
  argument,
  command,
  option,
  type CommandDeclaration,
} from "@auaust/extendo";

import type { CommandHost } from "#workflows/commands";

/**
 * Declares the command moving entries between logs, whose action asks
 * `host` once it runs.
 */
export function createMove(host: CommandHost): CommandDeclaration {
  return command({
    name: "move",
    description: "Move entries of any record kind to a log, keeping their IDs, none when one cannot move.",
    arguments: [
      argument({
        name: "ids",
        description: "the entries' IDs of any kinds",
        variadic: true,
        separator: ",",
      }),
    ],
    options: [
      option({
        name: "to",
        type: "string",
        placeholder: "log",
        description: "the log's name",
        required: true,
      }),
      option({
        name: "category",
        type: "string",
        placeholder: "name",
        description: "its existing category, where it has them",
      }),
    ],
    async action() {
      const { default: run } = await import("#bin/metalbrain/actions/move.ts");

      return run.bind(undefined, host);
    },
    parse(ids, { to, category }, _invocation) {
      return [ids, to, category];
    },
  });
}
