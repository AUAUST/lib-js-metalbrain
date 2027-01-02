import { argument, command } from "@auaust/extendo";

import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

/**
 * The command listing the questions entries await answers to, whose action
 * asks `host` once it runs.
 */
export default function (host: CommandHost, kind: WorkLogKind) {
  return command({
    name: "questions",
    description: "List the questions entries wait for the user to answer, under their entries.",
    arguments: [
      argument({
        name: "category",
        description: "list only this category's questions",
        optional: true,
      }),
    ],
    async action() {
      const {
        default: run,
      } = await import("#bin/metalbrain/backlog/actions/questions.ts");

      return run.bind(undefined, host, kind);
    },
  });
}
