import { describeWithheldLabels } from "#tools/github";
import type { IssueFinding } from "#tools/planning/contract";
import type { ManifestTarget } from "#tools/planning/drafts/types";

export function noteUncheckedLabels({
  labels,
  repository,
}: ManifestTarget): IssueFinding[] {
  return labels === undefined
    ? [
        {
          rule: "labels",
          message: `labels: not checked until publishing: ${describeWithheldLabels(repository)}`,
          severity: "info",
        },
      ]
    : [];
}
