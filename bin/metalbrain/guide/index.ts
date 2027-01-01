import { argument, command, type CommandDeclaration } from "@auaust/extendo";
import { helpNotes } from "@auaust/extendo/help";

import type { CommandHost } from "#workflows/commands";

/**
 * Declares the command finding and printing guides, whose action asks
 * `host` once it runs.
 */
export function createGuide(host: CommandHost): CommandDeclaration {
  return command({
    name: "guide",
    description: "List the guides reaching the project, advice its packages and itself give on recurring kinds of work, each by name and title with when it helps; or print the one named. Fails on an unknown name, naming those that exist.",
    annotations: [
      helpNotes({
        consider: "Before designing a change.",
      }),
    ],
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
