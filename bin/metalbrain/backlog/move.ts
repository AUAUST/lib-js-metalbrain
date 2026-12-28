import { argument, command, option } from "@auaust/extendo";

import type { CommandHost } from "#metalbrain/commands";

/**
 * The command moving a backlog entry to another category, whose action asks
 * `host` once it runs.
 */
export default function (host: CommandHost) {
  return command({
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
  });
}
