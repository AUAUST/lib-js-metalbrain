import {
  option,
  type CommandPath,
  type OptionDeclaration,
} from "@auaust/extendo";

import type { CommandHost } from "#workflows/commands";

/**
 * The `--event` of the `close` at `path`, when a kind it closes entries of
 * names closing events.
 */
export default async function (
  host: CommandHost,
  path: CommandPath,
): Promise<readonly OptionDeclaration[]> {
  const name = path.at(-2);

  const all = await host.loadHelpKinds();

  const kinds = all.filter((kind) => {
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
