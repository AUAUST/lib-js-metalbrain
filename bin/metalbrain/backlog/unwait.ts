import { argument, command } from "@auaust/extendo";

import type { CommandHost } from "#metalbrain/commands";

/**
 * The command removing what backlog entries wait on, whose action asks
 * `host` once it runs.
 */
export default function (host: CommandHost) {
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

      return run.bind(undefined, host);
    },
    parse(ids, _invocation) {
      return [ids, undefined];
    },
  });
}
