import { getRunContext } from "@auaust/extendo";

import { updateDraft, type DraftChanges } from "#tools/planning/drafts";
import type { CommandHost } from "#workflows/commands";

export default async function (
  host: CommandHost,
  reference: string,
  changes: DraftChanges,
): Promise<void> {
  const project = await host.loadProject();

  const lines = await updateDraft(
    await project.loadPlanning(),
    reference,
    changes,
  );

  await project.settle();

  for (const line of lines) {
    getRunContext().reporter.log(line);
  }
}
