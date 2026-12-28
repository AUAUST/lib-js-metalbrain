import { command, option } from "@auaust/extendo";
import { helpNotes } from "@auaust/extendo/help";

import type { CommandHost } from "#metalbrain/commands";

/**
 * The command creating a backlog category, whose action asks `host` once it runs.
 */
export default function (host: CommandHost) {
  return command({
    name: "create",
    description: "Create an empty backlog category.",
    annotations: [
      helpNotes({ consider: "When no backlog category owns a finding." }),
    ],
    options: [
      option({
        name: "category",
        type: "string",
        placeholder: "name",
        description: "lowercase words joined by dashes",
        required: true,
      }),
      option({
        name: "purpose",
        type: "string",
        placeholder: "text",
        description: "the product or behavior the category owns",
        required: true,
      }),
    ],
    async action() {
      const {
        default: run,
      } = await import("#bin/metalbrain/backlog/actions/create.ts");

      return run.bind(undefined, host);
    },
    parse({ category, purpose }, _invocation) {
      return [category, purpose];
    },
  });
}
