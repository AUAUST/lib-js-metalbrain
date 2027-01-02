import { isSameIssue, type IssueLocation } from "#tools/planning/contract";
import { resplitLog } from "#tools/planning/contract/constants";
import { renderResplit } from "#tools/planning/drafts/utils/renderResplit.ts";
import { resolveIssueLocation } from "#tools/planning/drafts/utils/resolveIssueLocation.ts";
import type {
  DraftsContext,
  PlanLog,
  Resplit,
} from "#tools/planning/drafts/types";

export function listResplitLogs(
  resplits: readonly Resplit[],
  context: DraftsContext,
  numbers: ReadonlyMap<string, IssueLocation>,
  date: string,
): readonly PlanLog[] {
  const plans: { plan: IssueLocation; reasons: Map<string, string[]> }[] = [];

  for (const { draft, plan, reason } of resplits) {
    const location = resolveIssueLocation(plan, context, numbers);

    let entry = plans.find((known) => isSameIssue(known.plan, location));

    if (entry === undefined) {
      entry = { plan: location, reasons: new Map() };

      plans.push(entry);
    }

    const {
      reference,
      text,
    } = renderResplit({ draft, reason }, location.repository, context, numbers);

    const references = entry.reasons.get(text) ?? [];

    references.push(reference);

    entry.reasons.set(text, references);
  }

  return plans.map(({ plan, reasons }) => {
    return {
      plan,
      name: resplitLog,
      lines: [...reasons].map(([reason, references]) => {
        return `- ${date} · ${references.join(", ")}: ${reason}`;
      }),
    };
  });
}
