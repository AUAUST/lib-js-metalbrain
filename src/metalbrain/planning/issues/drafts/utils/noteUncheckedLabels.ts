import { describeWithheldLabels } from "#metalbrain/planning/issues/api";
import type { IssueFinding } from "#metalbrain/planning/issues/contract";
import type { ManifestTarget } from "#metalbrain/planning/issues/drafts/types";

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
