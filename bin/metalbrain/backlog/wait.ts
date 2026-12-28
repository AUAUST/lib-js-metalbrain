import { argument, command, option } from "@auaust/extendo";
import { defined, entries } from "@auaust/toolkit/object";

import { backlog } from "#tools/records/backlog/constants";
import {
  statementWordCap,
  waitReasonWordCap,
} from "#tools/records/store/constants";
import type { CommandHost } from "#workflows/commands";

function describeWaits() {
  return entries(backlog.waits)
    .map(([name, { description }]) => `\`${name}\`, ${description}`)
    .join("; ");
}

/**
 * The command stating what backlog entries wait on, whose action asks
 * `host` once it runs.
 */
export default function (host: CommandHost) {
  return command({
    name: "wait",
    description: "State what entries wait on, replacing what they stated, none when an ID is unknown.",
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
        name: "on",
        type: "string",
        placeholder: "kind-or-id",
        description: `what they wait on: ${describeWaits()}; or another entry, as its ID`,
        required: true,
      }),
      option({
        name: "why",
        type: "string",
        placeholder: "reason",
        description: `the reason, on one line of at most ${waitReasonWordCap} words; required but on \`user\``,
      }),
      option({
        name: "questions",
        type: "string",
        placeholder: "question",
        description: `on \`user\`, in place of --why: a question whose answer they await, readable alone, on one line of at most ${statementWordCap} words`,
        multiple: true,
      }),
      option({
        name: "read",
        type: "string",
        placeholder: "commit",
        description: "the commit their sites were read at for that reason, such as HEAD; without it, the reason rests on their text alone",
      }),
    ],
    async action() {
      const {
        default: run,
      } = await import("#bin/metalbrain/backlog/actions/wait.ts");

      return run.bind(undefined, host);
    },
    parse(ids, { on, why, questions, read }, _invocation) {
      return [
        ids,
        defined({
          on,
          why,
          questions,
          read,
        }),
      ];
    },
  });
}
