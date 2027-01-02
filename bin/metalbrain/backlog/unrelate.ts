import { argument, command } from "@auaust/extendo";

import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

/**
 * The command removing relations of entries, whose action asks `host`
 * once it runs.
 */
export default function (host: CommandHost, kind: WorkLogKind) {
  return command({
    name: "unrelate",
    description: "Remove the relations between an entry and others, whichever side named them.",
    arguments: [
      argument({ name: "id", description: "the entry's ID" }),
      argument({
        name: "others",
        description: "the IDs of the entries no longer related to it",
        variadic: true,
        separator: ",",
      }),
    ],
    async action() {
      const {
        default: run,
      } = await import("#bin/metalbrain/backlog/actions/unrelate.ts");

      return run.bind(undefined, host, kind);
    },
    parse(id, others, _invocation) {
      return [id, others];
    },
  });
}
