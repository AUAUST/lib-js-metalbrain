import {
  argument,
  command,
  option,
  type CommandDeclaration,
} from "@auaust/extendo";

import type { CommandHost } from "#workflows/commands";

/**
 * Declares the commands managing agents' scratch copies, whose actions ask
 * `host` once they run.
 */
export function createScratch(host: CommandHost): CommandDeclaration {
  return command({
    name: "scratch",
    description: "Create, list and remove the scratch copies agents make for their trials.",
    subcommands: [
      command({
        name: "create",
        description: "Create a directory for a trial, empty or from a project, printing its path and the ID its removal takes, shown once.",
        arguments: [
          argument({
            name: "parent",
            description: "existing directory to create it in, normally the session's scratchpad",
          }),
        ],
        options: [
          option({
            name: "outside",
            type: "string",
            placeholder: "reason",
            description: "why <parent> is not the session's scratchpad, required then, though unchecked",
          }),
          option({
            name: "from",
            type: "string",
            placeholder: "directory",
            description: "project to copy: the files Git tracks or would track, uncommitted changes included, never `.git` nor nested repositories",
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/scratch/actions/create.ts");

          return run.bind(undefined, host);
        },
      }),
      command({
        name: "list",
        description: "List the project's scratch copies with their session, age and size, never their ID.",
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/scratch/actions/list.ts");

          return run.bind(undefined, host);
        },
      }),
      command({
        name: "remove",
        description: "Preview the removal of a scratch copy this session created, naming its unsaved work, or remove it with --confirm.",
        arguments: [
          argument({
            name: "id",
            description: "ID its creation printed",
          }),
        ],
        options: [
          option({
            name: "confirm",
            type: "string",
            placeholder: "stamp",
            description: "stamp the preview printed, valid until the copy's unsaved work changes",
          }),
          option({
            name: "discard-unsaved",
            type: "boolean",
            description: "accept losing the unsaved work the preview named",
            default: false,
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/scratch/actions/remove.ts");

          return run.bind(undefined, host);
        },
      }),
    ],
  });
}
