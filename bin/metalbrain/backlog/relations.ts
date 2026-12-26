import { argument, command } from "@auaust/extendo";

import type { CommandHost } from "#metalbrain/commands";

/**
 * Declares the commands relating backlog entries and removing their relations.
 */
export function createRelationCommands(host: CommandHost) {
  return {
    relate: command({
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

        return run.bind(undefined, host);
      },
      parse(id, others, _invocation) {
        return [id, others];
      },
    }),
    unrelate: command({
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
    }),
  };
}
