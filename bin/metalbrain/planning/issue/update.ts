import { argument, command, option } from "@auaust/extendo";

import type { CommandHost } from "#workflows/commands";

/**
 * The command changing an issue's metadata, whose action asks `host` once it runs.
 */
export default function (host: CommandHost) {
  return command({
    name: "update",
    description: "Change an issue's metadata in its draft, claimed if it has none, until published.",
    arguments: [
      argument({
        name: "ref",
        description: "the draft, as `new-<slug>`, or the issue, such as `123`",
      }),
    ],
    options: [
      option({
        name: "title",
        type: "string",
        placeholder: "title",
        description: "its title",
      }),
      option({
        name: "labels",
        type: "string",
        placeholder: "labels",
        description: "its labels, replacing those it has",
        multiple: true,
        separator: ",",
      }),
      option({
        name: "fields",
        type: "string",
        placeholder: "field",
        description: "a field of its type, as `<name>=<value>[,<value>]`",
        default: [],
        multiple: true,
      }),
      option({
        name: "blocked-by",
        type: "string",
        placeholder: "refs",
        description: "the issues blocking it, replacing those it has",
        multiple: true,
        separator: ",",
      }),
      option({
        name: "state",
        type: "string",
        placeholder: "state",
        description: "`open`, or why it closes",
        choices: ["open", "completed", "not planned", "duplicate"],
      }),
      option({
        name: "parent",
        type: "string",
        placeholder: "ref",
        description: "the issue to list it under, or `none`; readies every draft to publish with it",
      }),
      option({
        name: "after",
        type: "string",
        placeholder: "ref",
        description: "the sub-issue of --parent to place it after; defaults to last",
      }),
      option({
        name: "why",
        type: "string",
        placeholder: "reason",
        description: "why it leaves its parent, which a plan requires",
      }),
      option({
        name: "unset",
        type: "string",
        placeholder: "field",
        description: "`labels`, `blockedBy` or fields to empty",
        default: [],
        multiple: true,
        separator: ",",
      }),
    ],
    async action() {
      const {
        default: run,
      } = await import("#bin/metalbrain/planning/issue/actions/update.ts");

      return run.bind(undefined, host);
    },
  });
}
