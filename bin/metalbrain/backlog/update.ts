import { argument, command, option } from "@auaust/extendo";

import { fieldOptions } from "#bin/metalbrain/backlog/fields.ts";
import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

/**
 * The command changing an entry, whose action asks `host` once it runs.
 */
export default function (host: CommandHost, kind: WorkLogKind) {
  return command({
    name: "update",
    description: "Replace or remove fields of an entry.",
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

      return run.bind(undefined, host, kind);
    },
    parse(id, options, _invocation) {
      return [id, options];
    },
  });
}
