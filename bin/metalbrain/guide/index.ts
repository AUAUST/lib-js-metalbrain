import { argument, command, type CommandDeclaration } from "@auaust/extendo";

import type { CommandHost } from "#workflows/commands";

/**
 * Declares the command finding and printing guides, whose action asks
 * `host` once it runs.
 */
export function createGuide(host: CommandHost): CommandDeclaration {
  return command({
    name: "guide",
    description: "List the guides on recurring kinds of work and what installed packages help with, or print the guide named.",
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
