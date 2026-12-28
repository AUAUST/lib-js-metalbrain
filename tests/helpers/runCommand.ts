import { command, type CommandDeclaration } from "@auaust/extendo";

import { runDefinition } from "#tests/helpers/runDefinition.ts";

export function runCommand(
  name: string,
  declaration: CommandDeclaration,
  ...args: string[]
): ReturnType<typeof runDefinition> {
  return runDefinition(
    command({
      name: "program",
      description: "Run the tested command.",
      subcommands: [declaration],
    }),
    name,
    ...args,
  );
}
