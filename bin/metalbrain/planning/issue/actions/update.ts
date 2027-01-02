import { updateDraft, type DraftChanges } from "#tools/planning/drafts";
import type { CommandHost } from "#workflows/commands";

import changeDraft from "#bin/metalbrain/planning/issue/actions/changeDraft.ts";

export default async function (
  host: CommandHost,
  reference: string,
  changes: DraftChanges,
): Promise<void> {
  await changeDraft(host, (planning) => {
    return updateDraft(planning, reference, changes);
  });
}
