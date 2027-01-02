import {
  option,
  type CommandPath,
  type OptionDeclaration,
} from "@auaust/extendo";

import { recordKinds } from "#tools/records/kinds/constants";
import type { RecordKind } from "#tools/records/store";

/**
 * The `--event` of the `close` at `path`, when a kind it closes entries of
 * names closing events.
 */
export default function (path: CommandPath): readonly OptionDeclaration[] {
  const name = path.at(-2);

  const kinds: readonly RecordKind[] = recordKinds.filter((kind) => {
    return name === undefined || kind.name === name;
  });

  return kinds.some(({ closing }) => closing !== undefined)
    ? [
        option({
          name: "event",
          type: "string",
          placeholder: "name",
          description: "what closes them, where a log requires it; refusals list the names",
        }),
      ]
    : [];
}
