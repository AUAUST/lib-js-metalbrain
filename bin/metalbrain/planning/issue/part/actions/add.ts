import { addPart } from "#tools/planning/drafts";
import type { CommandHost } from "#workflows/commands";

import changeDraft from "#bin/metalbrain/planning/issue/actions/changeDraft.ts";

export default async function (
  host: CommandHost,
  reference: string,
  section: string,
  text: string,
): Promise<void> {
  await changeDraft(host, (planning) => {
    return addPart(planning, reference, section, text);
  });
}
