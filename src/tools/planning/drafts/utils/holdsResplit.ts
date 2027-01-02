import type { renderResplit } from "#tools/planning/drafts/utils/renderResplit.ts";

/**
 * Whether a line of a re-split log, as `listResplitLogs` writes them, states the
 * issue and the reason `renderResplit` gives, at any date.
 */
export function holdsResplit(
  lines: readonly string[],
  { reference, text }: ReturnType<typeof renderResplit>,
): boolean {
  return lines.some((line) => {
    const [
      ,
      references = "",
      reason,
    ] = /^- \S+ · (.+?): (.*)$/u.exec(line) ?? [];

    return reason === text && references.split(", ").includes(reference);
  });
}
