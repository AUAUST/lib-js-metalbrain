import { argument, command } from "@auaust/extendo";

import type { CommandHost } from "#metalbrain/commands";

/**
 * The command removing relations of backlog entries, whose action asks
 * `host` once it runs.
 */
export default function (host: CommandHost) {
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

      return run.bind(undefined, host);
    },
    parse(id, others, _invocation) {
      return [id, others];
    },
  });
}
