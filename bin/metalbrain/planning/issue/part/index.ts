import {
  argument,
  command,
  option,
  type CommandDeclaration,
} from "@auaust/extendo";

import type { CommandHost } from "#workflows/commands";

const reference = argument({
  name: "ref",
  description: "the draft, as `new-<slug>`, or the issue, such as `123`",
});

const section = argument({
  name: "section",
  description: "`Facts`, `Leads`, `Assumptions` or `Decisions`, or `<section> › <heading>`",
});

const number = argument({
  name: "number",
  description: "the part's number",
});

/**
 * Declares the commands changing the numbered parts of an issue's draft, whose
 * actions ask `host` once they run.
 */
export function createPart(host: CommandHost): CommandDeclaration {
  return command({
    name: "part",
    description: "Change a fact, lead, assumption or decision of an issue in its draft, claimed if it has none, until published.",
    subcommands: [
      command({
        name: "add",
        description: "Add a part last in its section, and print its number.",
        arguments: [
          reference,
          section,
          argument({ name: "text", description: "the part, in Markdown" }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/planning/issue/part/actions/add.ts");

          return run.bind(undefined, host);
        },
      }),
      command({
        name: "update",
        aliases: ["edit"],
        description: "Correct a part's text under its number.",
        arguments: [
          reference,
          section,
          number,
          argument({ name: "text", description: "its whole new text" }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/planning/issue/part/actions/update.ts");

          return run.bind(undefined, host);
        },
      }),
      command({
        name: "remove",
        description: "Remove a part, leaving a note under its number once GitHub holds it.",
        arguments: [reference, section, number],
        options: [
          option({
            name: "merged-into",
            type: "string",
            placeholder: "part",
            description: "the part now holding it, such as `Decisions 3 of #12`",
          }),
          option({
            name: "dropped",
            type: "string",
            placeholder: "why",
            description: "why nothing holds a fact or decision any more, read after `Dropped because`",
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/planning/issue/part/actions/remove.ts");

          return run.bind(undefined, host);
        },
      }),
      command({
        name: "disprove",
        description: "Strike a lead or assumption, the finding disproving it after it.",
        arguments: [
          reference,
          section,
          number,
          argument({ name: "finding", description: "what disproves it" }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/planning/issue/part/actions/disprove.ts");

          return run.bind(undefined, host);
        },
      }),
      command({
        name: "move",
        description: "Move a part last into another section or issue of its repository, leaving a note, and print its new number.",
        arguments: [reference, section, number],
        options: [
          option({
            name: "to",
            type: "string",
            placeholder: "ref",
            description: "the issue or draft taking it; defaults to its own",
          }),
          option({
            name: "section",
            type: "string",
            placeholder: "section",
            description: "the section taking it; defaults to its own",
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/planning/issue/part/actions/move.ts");

          return run.bind(undefined, host);
        },
      }),
    ],
  });
}
