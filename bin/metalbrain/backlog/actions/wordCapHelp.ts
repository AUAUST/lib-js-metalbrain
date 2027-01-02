import { statementWordCap } from "#tools/records/store/constants";
import type { WorkLogKind } from "#tools/records/logs";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  kind: WorkLogKind,
): Promise<string> {
  const wordCaps = await host.loadHelpWordCaps();

  return `An entry holds at most ${wordCaps[kind.wordCap]} words across its title and details, sites, facts and leads aside: the ${kind.wordCap} word cap. Each fact or lead holds at most ${statementWordCap} words.`;
}
