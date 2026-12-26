import { argument, command, CommandUsageError, option } from "@auaust/extendo";
import { helpNotes } from "@auaust/extendo/help";
import { keys } from "@auaust/toolkit/object";

import { full, since, until } from "#bin/metalbrain/logs";
import { backlog } from "#metalbrain/backlog/constants";
import { isRecordId } from "#metalbrain/records";
import { facts, leads } from "#metalbrain/records/constants";
import type { CommandHost } from "#metalbrain/commands";

function pickForm(
  name: string,
  positional: string | undefined,
  flagged: string | undefined,
) {
  if (
    positional !== undefined &&
    flagged !== undefined &&
    positional !== flagged
  ) {
    throw new CommandUsageError(
      `The ${name} is given both as an argument, \`${positional}\`, and as --${name}, \`${flagged}\`: give it once`,
    );
  }

  return positional ?? flagged;
}

function requireForm(
  name: string,
  positional: string | undefined,
  flagged: string | undefined,
) {
  const value = pickForm(name, positional, flagged);

  if (value === undefined) {
    throw new CommandUsageError(
      `missing the ${name}: give it as an argument or as --${name}`,
    );
  }

  return value;
}

function listWaitKinds() {
  return keys(backlog.waits)
    .map((name) => `\`${name}\``)
    .join(", ");
}

function checkAwaited(awaited: string | undefined) {
  if (
    awaited !== undefined &&
    !isRecordId(awaited) &&
    !Object.hasOwn(backlog.waits, awaited)
  ) {
    throw new CommandUsageError(
      `--waits-on ${awaited}: expected one of ${listWaitKinds()}, or an entry ID`,
    );
  }

  return awaited;
}

const fieldOptions = [
  option({
    name: "sites",
    type: "string",
    placeholder: "sites",
    description: "sites, comma-separated or one per --sites: `<path>`, `<path>:<line>` or `<path>:<start>-<end>` from the project root, naming an existing file or directory; issues as any issue reference: `123`, `#123`, `toolkit.123`, `<owner>/<repo>#123` or their URL; whole repositories as `<owner>/<repo>` or their URL",
    multiple: true,
    separator: ",",
  }),
  option({
    name: "why",
    type: "string",
    placeholder: "text",
    description: "context",
    multiple: true,
  }),
  option({
    name: "want",
    type: "string",
    placeholder: "text",
    description: "expected outcome",
    multiple: true,
  }),
  option({
    name: "done",
    type: "string",
    placeholder: "text",
    description: "completion or obsolescence condition",
    multiple: true,
  }),
  option({
    name: "facts",
    type: "string",
    placeholder: "fact",
    description: facts.description,
    multiple: true,
  }),
  option({
    name: "leads",
    type: "string",
    placeholder: "lead",
    description: leads.description,
    multiple: true,
  }),
] as const;

/**
 * Declares the command listing backlog entries.
 */
export function createListCommand(host: CommandHost) {
  return command({
    name: "list",
    description: "List the backlog entries.",
    arguments: [
      argument({
        name: "category",
        description: "list only this category's entries; or give --category",
        optional: true,
      }),
    ],
    options: [
      option({
        name: "category",
        type: "string",
        placeholder: "name",
        description: "list only this category's entries; or give it as the argument",
      }),
      option({
        name: "takeable",
        type: "boolean",
        default: false,
        description: "only entries waiting on nothing",
        conflicts: ["waits-on", "due"],
      }),
      option({
        name: "waits-on",
        type: "string",
        placeholder: "kind-or-id",
        description: `only entries waiting on one of ${listWaitKinds()}, or on the entry of that ID`,
      }),
      option({
        name: "due",
        type: "boolean",
        default: false,
        description: "only waiting entries to check again: the entry awaited is closed, the reason of another wait rests on text alone, or a commit changed a site since it was read",
      }),
      full,
      since,
      until,
    ],
    async action() {
      const {
        default: run,
      } = await import("#bin/metalbrain/backlog/actions/list.ts");

      return run.bind(undefined, host);
    },
    parse(
      positional,
      { category, full: printsFull, takeable, waitsOn, due, ...period },
      _invocation,
    ) {
      return [
        pickForm("category", positional, category),
        printsFull,
        period,
        {
          takeable,
          waitsOn: checkAwaited(waitsOn),
          due,
        },
      ];
    },
  });
}

/**
 * Declares the command adding a backlog entry.
 */
export function createAddCommand(host: CommandHost) {
  return command({
    name: "add",
    description: "Add a backlog entry and print its ID.",
    arguments: [
      argument({
        name: "category",
        description: "an existing category's name; or give --category",
        optional: true,
      }),
      argument({
        name: "title",
        description: "the problem or need; or give --title",
        optional: true,
      }),
    ],
    options: [
      option({
        name: "category",
        type: "string",
        placeholder: "name",
        description: "an existing category's name; or give it as the first argument",
      }),
      option({
        name: "title",
        type: "string",
        placeholder: "title",
        description: "the problem or need; or give it as the second argument",
      }),
      ...fieldOptions,
      option({
        name: "related",
        type: "string",
        placeholder: "ids",
        description: "the IDs of entries to consider together with it",
        multiple: true,
        separator: ",",
      }),
      option({
        name: "keywords",
        type: "string",
        placeholder: "keywords",
        description: "extra terms for the similar-entry search, not stored",
        multiple: true,
        separator: ",",
      }),
    ],
    annotations: [
      helpNotes({
        async after() {
          const {
            default: describeWordCaps,
          } = await import("#bin/metalbrain/backlog/actions/wordCapHelp.ts");

          return describeWordCaps(host);
        },
      }),
    ],
    async action() {
      const {
        default: run,
      } = await import("#bin/metalbrain/backlog/actions/add.ts");

      return run.bind(undefined, host);
    },
    parse(
      positionalCategory,
      positionalTitle,
      { category, title, ...fields },
      _invocation,
    ) {
      return [
        requireForm("category", positionalCategory, category),
        requireForm("title", positionalTitle, title),
        fields,
      ];
    },
  });
}

/**
 * Declares the command changing a backlog entry.
 */
export function createUpdateCommand(host: CommandHost) {
  return command({
    name: "update",
    description: "Replace or remove fields of a backlog entry.",
    arguments: [argument({ name: "id", description: "the entry's ID" })],
    options: [
      option({
        name: "title",
        type: "string",
        placeholder: "title",
        description: "the problem or need",
      }),
      ...fieldOptions,
      option({
        name: "unset",
        type: "string",
        placeholder: "field",
        description: "fields to remove: `sites`, `why`, `want`, `done`, `facts` or `leads`",
        default: [],
        multiple: true,
        separator: ",",
      }),
    ],
    async action() {
      const {
        default: run,
      } = await import("#bin/metalbrain/backlog/actions/update.ts");

      return run.bind(undefined, host);
    },
    parse(id, options, _invocation) {
      return [id, options];
    },
  });
}
