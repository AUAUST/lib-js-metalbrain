import { argument, command } from "@auaust/extendo";

import type { CommandHost } from "#metalbrain/commands";

/**
 * The command printing backlog entries in full, whose action asks `host`
 * once it runs.
 */
export default function (host: CommandHost) {
  return command({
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
      const { default: run } = await import("#bin/metalbrain/actions/show.ts");

      return run.bind(undefined, host);
    },
    parse(ids, _invocation) {
      return [ids, "backlog"];
    },
  });
}
