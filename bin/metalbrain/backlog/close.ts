import { argument, command } from "@auaust/extendo";
import { isString } from "@auaust/toolkit";

import { event } from "#bin/metalbrain/logs";
import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

/**
 * The command removing entries, whose action asks `host` once it runs.
 */
export default function (host: CommandHost, kind: WorkLogKind) {
  return command({
    name: "close",
    description: "Remove entries, none when an ID is unknown; deletes a category left empty.",
    arguments: [
      argument({
        name: "ids",
        description: "the entries' IDs",
        variadic: true,
        separator: ",",
      }),
    ],
    options: [
      () => {
        return kind.closing === undefined ? [] : [event];
      },
    ],
    async action() {
      const { default: run } = await import("#bin/metalbrain/actions/close.ts");

      return run.bind(undefined, host);
    },
    parse(ids, options, _invocation) {
      return [
        ids,
        kind.name,
        isString(options.event) ? options.event : undefined,
      ];
    },
  });
}
