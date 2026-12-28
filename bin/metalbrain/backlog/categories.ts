import { command } from "@auaust/extendo";
import { helpNotes } from "@auaust/extendo/help";

import type { CommandHost } from "#metalbrain/commands";

/**
 * The command listing backlog categories, whose action asks `host` once it runs.
 */
export default function (host: CommandHost) {
  return command({
    name: "categories",
    description: "List the backlog categories with their purposes.",
    annotations: [
      helpNotes({
        consider: "Before adding an entry, which `add` files under an existing category.",
      }),
    ],
    async action() {
      const {
        default: run,
      } = await import("#bin/metalbrain/backlog/actions/categories.ts");

      return run.bind(undefined, host);
    },
  });
}
