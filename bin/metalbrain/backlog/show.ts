import { argument, command } from "@auaust/extendo";

import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

/**
 * The command printing entries in full, whose action asks `host` once it runs.
 */
export default function (host: CommandHost, kind: WorkLogKind) {
  return command({
    name: "show",
    description: "Print entries in full.",
    arguments: [
      argument({
        name: "ids",
        description: "the entries' IDs",
        variadic: true,
        separator: ",",
      }),
    ],
    async action() {
      const { default: run } = await import("#bin/metalbrain/actions/show.ts");

      return run.bind(undefined, host);
    },
    parse(ids, _invocation) {
      return [ids, kind.name];
    },
  });
}
