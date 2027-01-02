import { argument, command } from "@auaust/extendo";

import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

/**
 * The command relating entries, whose action asks `host` once it runs.
 */
export default function (host: CommandHost, kind: WorkLogKind) {
  return command({
    name: "relate",
    description: "Name entries to consider together with an entry; either side shows them, and closing one lists the others.",
    arguments: [
      argument({ name: "id", description: "the entry's ID" }),
      argument({
        name: "others",
        description: "the IDs of the entries related to it",
        variadic: true,
        separator: ",",
      }),
    ],
    async action() {
      const {
        default: run,
      } = await import("#bin/metalbrain/backlog/actions/relate.ts");

      return run.bind(undefined, host, kind);
    },
    parse(id, others, _invocation) {
      return [id, others];
    },
  });
}
