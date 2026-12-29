import {
  argument,
  command,
  option,
  type CommandDeclaration,
} from "@auaust/extendo";
import { helpNotes } from "@auaust/extendo/help";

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
        description: "Create a directory for a trial, empty or filled with --from, and record that this session owns it; print its path and the ID removing it takes, shown only then. Refuses a volume with less than 10 GB free.",
        annotations: [
          helpNotes({
            consider: "Before copying, cloning, packing or installing a project for a trial.",
          }),
        ],
        arguments: [
          argument({
            name: "parent",
            description: "existing directory to create it in: the session's scratchpad, otherwise with --outside",
          }),
        ],
        options: [
          option({
            name: "outside",
            type: "string",
            placeholder: "reason",
            description: "why it cannot be in the session's scratchpad, which the command cannot tell apart",
          }),
          option({
            name: "from",
            type: "string",
            placeholder: "directory",
            description: "project directory to fill it from, with the files Git tracks or would track, uncommitted changes included, never ignored files, nested repositories nor `.git`; takes almost no disk space where the volume clones files",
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
        description: "List the scratch copies recorded in the project, with their session, age and size, without their IDs, which only their creators hold.",
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/scratch/actions/list.ts");

          return run.bind(undefined, host);
        },
      }),
      command({
        name: "remove",
        description: "Preview the removal of a scratch copy this session created, naming its uncommitted files and the commits found nowhere else, or remove it with --confirm. Refuses what no record proves the session created.",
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
