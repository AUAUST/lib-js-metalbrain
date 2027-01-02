import { argument, command, CommandUsageError, option } from "@auaust/extendo";
import { keys } from "@auaust/toolkit/object";

import { full, pickForm, since, until } from "#bin/metalbrain/logs";
import { isRecordId } from "#tools/records/store/ids";
import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

function listWaitKinds(kind: WorkLogKind) {
  return keys(kind.waits)
    .map((name) => `\`${name}\``)
    .join(", ");
}

function checkAwaited(kind: WorkLogKind, awaited: string | undefined) {
  if (
    awaited !== undefined &&
    !isRecordId(awaited) &&
    !Object.hasOwn(kind.waits, awaited)
  ) {
    throw new CommandUsageError(
      `--waits-on ${awaited}: expected one of ${listWaitKinds(kind)}, or an entry ID`,
    );
  }

  return awaited;
}

/**
 * The command listing entries, whose action asks `host` once it runs.
 */
export default function (host: CommandHost, kind: WorkLogKind) {
  return command({
    name: "list",
    description: "List the entries.",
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
        description: `only entries waiting on one of ${listWaitKinds(kind)}, or on the entry of that ID`,
      }),
      option({
        name: "due",
        type: "boolean",
        default: false,
        description: "only waiting entries to check again: what they await closed, a site changed, or their reason rests on text alone",
      }),
      full,
      since,
      until,
    ],
    async action() {
      const {
        default: run,
      } = await import("#bin/metalbrain/backlog/actions/list.ts");

      return run.bind(undefined, host, kind);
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
          waitsOn: checkAwaited(kind, waitsOn),
          due,
        },
      ];
    },
  });
}
