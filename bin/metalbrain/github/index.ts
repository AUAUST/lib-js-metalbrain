import { command, type CommandDeclaration } from "@auaust/extendo";

import { createLabels } from "#bin/metalbrain/github/labels";
import type { CommandHost } from "#workflows/commands";

/**
 * Declares the commands handling GitHub metadata, whose actions ask `host`
 * once they run.
 */
export function createGithub(host: CommandHost): CommandDeclaration {
  return command({
    name: "github",
    description: "Snapshot GitHub metadata and sync the current repository's labels.",
    subcommands: [
      command({
        name: "fetch",
        description: "Refresh the committed snapshot of the registered repositories' labels, issue types and fields.",
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/github/actions/fetch.ts");

          return run.bind(undefined, host);
        },
      }),
      createLabels(host),
    ],
  });
}
