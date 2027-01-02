import { renderDraft } from "#tools/planning/drafts/utils/renderDraft.ts";
import { locateDraft } from "#tools/planning/reads";
import type { OpenedDraft } from "#tools/planning/drafts/types";
import type { PlanningHost } from "#tools/planning/host";

export async function saveDraft(
  host: PlanningHost,
  { stem, manifest, body }: OpenedDraft,
): Promise<void> {
  await host.workspace.filesystem.write(
    locateDraft(stem),
    renderDraft(manifest, body),
  );
}
