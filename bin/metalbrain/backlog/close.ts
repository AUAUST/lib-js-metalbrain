import { argument, command } from "@auaust/extendo";

import type { CommandHost } from "#metalbrain/commands";

/**
 * The command removing backlog entries, whose action asks `host` once it runs.
 */
export default function (host: CommandHost) {
  return command({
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
      const { default: run } = await import("#bin/metalbrain/actions/close.ts");

      return run.bind(undefined, host);
    },
    parse(ids, _invocation) {
      return [ids, "backlog"];
    },
  });
}
