import { argument, command, option } from "@auaust/extendo";
import { helpNotes } from "@auaust/extendo/help";

import { fieldOptions } from "#bin/metalbrain/backlog/fields.ts";
import { requireForm } from "#bin/metalbrain/logs";
import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

/**
 * The command adding an entry, whose action asks `host` once it runs.
 */
export default function (host: CommandHost, kind: WorkLogKind) {
  return command({
    name: "add",
    description: "Add an entry and print its ID.",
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

          return describeWordCaps(host, kind);
        },
      }),
    ],
    async action() {
      const {
        default: run,
      } = await import("#bin/metalbrain/backlog/actions/add.ts");

      return run.bind(undefined, host, kind);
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
