import { argument, command, option } from "@auaust/extendo";

import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

/**
 * The command moving an entry to another category, whose action asks
 * `host` once it runs.
 */
export default function (host: CommandHost, kind: WorkLogKind) {
  return command({
    name: "move",
    description: "Move an entry to another category, keeping its ID; deletes a category left empty.",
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

      return run.bind(undefined, host, kind);
    },
    parse(id, { category }, _invocation) {
      return [id, category];
    },
  });
}
