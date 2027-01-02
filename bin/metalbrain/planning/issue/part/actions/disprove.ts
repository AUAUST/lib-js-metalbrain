import { replacePart } from "#tools/planning/drafts";
import type { CommandHost } from "#workflows/commands";

import changeDraft from "#bin/metalbrain/planning/issue/actions/changeDraft.ts";

export default async function (
  host: CommandHost,
  reference: string,
  section: string,
  number: string,
  finding: string,
): Promise<void> {
  await changeDraft(host, (planning) => {
    return replacePart(planning, reference, { section, number }, { finding });
  });
}
