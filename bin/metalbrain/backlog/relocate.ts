import { argument, command } from "@auaust/extendo";

import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

/**
 * The command rewriting the sites under a moved path, whose action asks
 * `host` once it runs.
 */
export default function (host: CommandHost, kind: WorkLogKind) {
  return command({
    name: "relocate",
    description: "Rewrite the sites under a moved file or directory to its new path.",
    arguments: [
      argument({
        name: "old",
        description: "the file's or directory's former path from the project root",
      }),
      argument({
        name: "new",
        description: "its new path from the project root",
      }),
    ],
    async action() {
      const {
        default: run,
      } = await import("#bin/metalbrain/backlog/actions/relocate.ts");

      return run.bind(undefined, host, kind);
    },
  });
}
