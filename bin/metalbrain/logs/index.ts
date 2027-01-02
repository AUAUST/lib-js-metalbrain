import {
  argument,
  command,
  CommandUsageError,
  option,
  type CommandDeclaration,
  type CommandPath,
} from "@auaust/extendo";
import { helpNotes } from "@auaust/extendo/help";
import { isString } from "@auaust/toolkit";
import { assemble } from "@auaust/toolkit/array";
import { cache } from "@auaust/toolkit/function";

import { parsePointInTime } from "#tools/records/store/time";
import type { CommandHost } from "#workflows/commands";

/**
 * The value given as an argument or as the option `name`, in either form.
 *
 * @throws {CommandUsageError} When both are given.
 */
export function pickForm(
  name: string,
  positional: string | undefined,
  flagged: string | undefined,
) {
  if (positional !== undefined && flagged !== undefined) {
    throw new CommandUsageError(
      `The ${name} is given both as an argument, \`${positional}\`, and as --${name}, \`${flagged}\`: give it once`,
    );
  }

  return positional ?? flagged;
}

/**
 * The value `pickForm` picks, required.
 *
 * @throws {CommandUsageError} When neither form is given, or both are.
 */
export function requireForm(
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

/**
 * The other names of the command reading an entry, `show`, in every record group.
 */
export const readAliases = ["read"] as const;

/**
 * The other names of the command changing an entry, `update`, in every
 * record group.
 */
export const updateAliases = ["edit"] as const;

export const full = option({
  name: "full",
  type: "boolean",
  description: "print each entry in full, as `show` prints it",
  default: false,
});

/**
 * What closes an entry, for the logs naming it.
 */
export const event = option({
  name: "event",
  type: "string",
  placeholder: "name",
  description: "what closes them, where a log requires it; refusals list the names",
});

function parseWhen(text: string): Date {
  const when = parsePointInTime(text, new Date());

  if (when === undefined) {
    throw new CommandUsageError(
      "Expected a duration back from now, as `<n>h`, `<n>d` or `<n>w`, or an ISO 8601 date or date-time.",
    );
  }

  return when;
}

export const since = option({
  name: "since",
  type: "string",
  placeholder: "when",
  description: "only entries created at or after <when>: `<n>h`, `<n>d` or `<n>w` ago, or an ISO 8601 date or date-time",
  parse: parseWhen,
});

export const until = option({
  name: "until",
  type: "string",
  placeholder: "when",
  description: "only entries created at or before <when>, in the forms of --since",
  parse: parseWhen,
});

/**
 * The commands every record group may hold, whose actions ask `host` once they
 * run, declared once per host as help groups the groups sharing them.
 */
export const createLogCommands = cache((host: CommandHost) => {
  return {
    search: command({
      name: "search",
      description: "Rank entries against a query; at the top level, across every record kind.",
      arguments: [
        argument({
          name: "query",
          description: "the query in GitHub code search syntax, its arguments joined by spaces; `field:value` filters by an entry field",
          optional: true,
          variadic: true,
        }),
      ],
      options: [
        since,
        until,
        async () => {
          const {
            default: listOptions,
          } = await import("#bin/metalbrain/actions/searchOptions.ts");

          return listOptions();
        },
      ],
      async action() {
        const {
          default: run,
        } = await import("#bin/metalbrain/actions/search.ts");

        return run.bind(undefined, host);
      },
      parse(words, options, { path }) {
        return [words, options, path.at(-2), options];
      },
    }),
    merge: command({
      name: "merge",
      description: "Remove a new entry recording what another does, and tap the kept one.",
      annotations: [
        helpNotes({
          after: "Only the note stays of the removed entry: first copy what the kept one lacks with `update`.",
        }),
      ],
      arguments: [
        argument({ name: "new-id", description: "the entry to remove" }),
        argument({ name: "kept-id", description: "the entry to keep and tap" }),
      ],
      options: [
        option({
          name: "note",
          type: "string",
          placeholder: "text",
          description: "the tap's note, on one line; defaults to the removed entry's title or subject",
        }),
      ],
      async action() {
        const {
          default: run,
        } = await import("#bin/metalbrain/actions/merge.ts");

        return run.bind(undefined, host);
      },
      parse(removed, kept, { note }, { path }) {
        return [removed, kept, note, path.at(-2) ?? ""];
      },
    }),
    tap: command({
      name: "tap",
      description: "Record that entries mattered again, none when an ID is unknown.",
      arguments: [
        argument({
          name: "ids",
          description: "the entries' IDs",
          variadic: true,
          separator: ",",
        }),
      ],
      options: [
        option({
          name: "note",
          type: "string",
          placeholder: "text",
          description: "context the entries lack, on one line",
        }),
      ],
      async action() {
        const { default: run } = await import("#bin/metalbrain/actions/tap.ts");

        return run.bind(undefined, host);
      },
      parse(ids, { note }, { path }) {
        return [ids, note, path.at(-2) ?? ""];
      },
    }),
    add: command({
      name: "add",
      description: "Add an entry and print its ID.",
      arguments: [
        argument({
          name: "subject",
          description: "what the entry is about, in a few words; or give --subject",
          optional: true,
        }),
      ],
      options: [
        option({
          name: "keywords",
          type: "string",
          placeholder: "keywords",
          description: "extra terms for the similar-entry search, not stored",
          multiple: true,
          separator: ",",
        }),
        async (path: CommandPath) => {
          const {
            default: listFieldOptions,
          } = await import("#bin/metalbrain/logs/actions/fieldOptions.ts");

          return listFieldOptions(host, path);
        },
      ],
      async action() {
        const {
          default: run,
        } = await import("#bin/metalbrain/logs/actions/add.ts");

        return run.bind(undefined, host);
      },
      parse(subject, options, { path }) {
        const given = isString(options.subject) ? options.subject : undefined;

        return [
          path.at(-2) ?? "",
          { ...options, subject: requireForm("subject", subject, given) },
          options.keywords ?? [],
        ];
      },
    }),
    list: command({
      name: "list",
      description: "List the entries.",
      options: [
        full,
        since,
        until,
        async (path: CommandPath) => {
          const {
            default: listFilterOptions,
          } = await import("#bin/metalbrain/logs/actions/filterOptions.ts");

          return listFilterOptions(host, path);
        },
      ],
      async action() {
        const {
          default: run,
        } = await import("#bin/metalbrain/logs/actions/list.ts");

        return run.bind(undefined, host);
      },
      parse(options, { path }) {
        const { full: printsFull, ...period } = options;

        return [path.at(-2) ?? "", options, printsFull, period];
      },
    }),
    show: command({
      name: "show",
      aliases: readAliases,
      description: "Print entries in full.",
      arguments: [
        argument({
          name: "ids",
          description: "the entries' IDs",
          variadic: true,
          separator: ",",
        }),
      ],
      async action() {
        const {
          default: run,
        } = await import("#bin/metalbrain/actions/show.ts");

        return run.bind(undefined, host);
      },
      parse(ids, { path }) {
        return [ids, path.at(-2) ?? ""];
      },
    }),
    update: command({
      name: "update",
      aliases: updateAliases,
      description: "Replace or remove fields of an entry.",
      arguments: [argument({ name: "id", description: "the entry's ID" })],
      options: [
        async (path: CommandPath) => {
          const {
            default: listFieldOptions,
          } = await import("#bin/metalbrain/logs/actions/fieldOptions.ts");

          return listFieldOptions(host, path);
        },
      ],
      async action() {
        const {
          default: run,
        } = await import("#bin/metalbrain/logs/actions/update.ts");

        return run.bind(undefined, host);
      },
      parse(id, options, { path }) {
        return [path.at(-2) ?? "", id, options];
      },
    }),
    close: command({
      name: "close",
      description: "Remove entries, none when an ID is unknown.",
      arguments: [
        argument({
          name: "ids",
          description: "the entries' IDs",
          variadic: true,
          separator: ",",
        }),
      ],
      options: [
        async (path: CommandPath) => {
          const {
            default: listOptions,
          } = await import("#bin/metalbrain/actions/closeOptions.ts");

          return listOptions(host, path);
        },
      ],
      async action() {
        const {
          default: run,
        } = await import("#bin/metalbrain/actions/close.ts");

        return run.bind(undefined, host);
      },
      parse(ids, { event }, { path }) {
        return [ids, path.at(-2) ?? "", isString(event) ? event : undefined];
      },
    }),
    stats: command({
      name: "stats",
      description: "Count the entries per subject, flagging recurring subjects.",
      async action() {
        const {
          default: run,
        } = await import("#bin/metalbrain/logs/actions/stats.ts");

        return run.bind(undefined, host);
      },
      parse({ path }) {
        return [path.at(-2) ?? ""];
      },
    }),
  };
});

export function defineLogGroup(
  host: CommandHost,
  {
    name,
    purpose,
    taps,
  }: {
    name: string;
    purpose: string;
    taps?: boolean;
  },
): CommandDeclaration {
  const commands = createLogCommands(host);

  return command({
    name,
    description: purpose,
    subcommands: assemble(
      [commands.add, commands.list, commands.search, commands.show],
      taps === true && [commands.tap, commands.merge],
      [commands.update, commands.close, commands.stats],
    ),
  });
}
