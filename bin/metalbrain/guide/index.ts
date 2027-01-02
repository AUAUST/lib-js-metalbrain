import { argument, command, type CommandDeclaration } from "@auaust/extendo";

import type { CommandHost } from "#workflows/commands";

/**
 * Declares the command finding and printing guides, whose action asks
 * `host` once it runs.
 */
export function createGuide(host: CommandHost): CommandDeclaration {
  return command({
    name: "guide",
    description: "List the guides, advice on recurring kinds of work, each with when it helps, or print the one named.",
    arguments: [
      argument({
        name: "name",
        description: "guide to print, as listed",
        optional: true,
      }),
    ],
    async action() {
      const {
        default: run,
      } = await import("#bin/metalbrain/guide/actions/guide.ts");

      return run.bind(undefined, host);
    },
  });
}
