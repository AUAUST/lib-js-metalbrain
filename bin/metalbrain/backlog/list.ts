import { argument, command, CommandUsageError, option } from "@auaust/extendo";
import { keys } from "@auaust/toolkit/object";

import { pickForm } from "#bin/metalbrain/backlog/forms.ts";
import { full, since, until } from "#bin/metalbrain/logs";
import { backlog } from "#tools/records/backlog/constants";
import { isRecordId } from "#tools/records/store/ids";
import type { CommandHost } from "#workflows/commands";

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

/**
 * The command listing backlog entries, whose action asks `host` once it runs.
 */
export default function (host: CommandHost) {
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
