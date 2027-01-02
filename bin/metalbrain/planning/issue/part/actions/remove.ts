import { removePart } from "#tools/planning/drafts";
import type { CommandHost } from "#workflows/commands";

import changeDraft from "#bin/metalbrain/planning/issue/actions/changeDraft.ts";

export default async function (
  host: CommandHost,
  reference: string,
  section: string,
  number: string,
  options: {
    readonly mergedInto?: string | undefined;
    readonly dropped?: string | undefined;
  },
): Promise<void> {
  await changeDraft(host, (planning) => {
    return removePart(planning, reference, { section, number }, options);
  });
}
