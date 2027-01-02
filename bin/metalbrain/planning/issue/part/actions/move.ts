import { movePart } from "#tools/planning/drafts";
import type { CommandHost } from "#workflows/commands";

import changeDraft from "#bin/metalbrain/planning/issue/actions/changeDraft.ts";

export default async function (
  host: CommandHost,
  reference: string,
  section: string,
  number: string,
  {
    to,
    section: into,
  }: {
    readonly to?: string | undefined;
    readonly section?: string | undefined;
  },
): Promise<void> {
  await changeDraft(host, (planning) => {
    return movePart(
      planning,
      reference,
      { section, number },
      { issue: to, section: into },
    );
  });
}
