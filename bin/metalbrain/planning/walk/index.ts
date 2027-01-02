import {
  argument,
  command,
  CommandUsageError,
  option,
  type CommandDeclaration,
} from "@auaust/extendo";

import type { CommandHost } from "#workflows/commands";

function parsePlanDepth(value: string) {
  if (value === "all") {
    return Number.POSITIVE_INFINITY;
  }

  const depth = Number(value);

  if (!Number.isInteger(depth) || depth < 0) {
    throw new CommandUsageError("Expected a non-negative integer or `all`.");
  }

  return depth;
}

/**
 * Declares the commands checking a walked issue tree, whose actions ask
 * `host` once they run.
 */
export function createWalk(host: CommandHost): CommandDeclaration {
  return command({
    name: "walk",
    description: "Check a walked issue tree.",
    subcommands: [
      command({
        name: "check",
        description: "Report the state and findings of an issue's tree, then the issues ready to take up and the next; exits 1 when stuck.",
        arguments: [
          argument({
            name: "ref",
            description: "the issue: `123`, `<repo>.123`, `<owner>/<repo>#123` or its URL",
          }),
        ],
        options: [
          option({
            name: "depth",
            type: "string",
            placeholder: "depth",
            description: "levels of plans walked: 1 leaves nested plans out of the ready set, 2 walks the direct ones too, `all` every one",
            default: 1,
            parse: parsePlanDepth,
          }),
          option({
            name: "checkout",
            type: "string",
            placeholder: "checkout",
            description: "checkout whose commits closing issues count, beside the current one's: `<repo>=<directory>[@<ref>]`",
            default: [],
            multiple: true,
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/planning/walk/actions/check.ts");

          return run.bind(undefined, host);
        },
      }),
    ],
  });
}
