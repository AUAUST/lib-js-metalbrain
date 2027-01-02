import { argument, command } from "@auaust/extendo";

import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

/**
 * The command removing what entries wait on, whose action asks `host`
 * once it runs.
 */
export default function (host: CommandHost, kind: WorkLogKind) {
  return command({
    name: "unwait",
    description: "Remove what entries wait on, making them takeable, none when an ID is unknown or waits on nothing.",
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
      } = await import("#bin/metalbrain/backlog/actions/wait.ts");

      return run.bind(undefined, host, kind);
    },
    parse(ids, _invocation) {
      return [ids, undefined];
    },
  });
}
