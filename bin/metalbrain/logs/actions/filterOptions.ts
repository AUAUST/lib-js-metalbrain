import {
  option,
  type CommandPath,
  type OptionDeclaration,
} from "@auaust/extendo";

import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  path: CommandPath,
): Promise<readonly OptionDeclaration[]> {
  const kind = await host.findLogKind(path.at(-2) ?? "");

  return Object.entries(kind.fields)
    .filter(([, { type }]) => {
      return type === "line";
    })
    .map(([key]) => {
      return option({
        name: key,
        type: "string",
        placeholder: "text",
        description: `only entries whose ${key} is <text>`,
      });
    });
}
