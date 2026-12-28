import { splitSections } from "#foundation/markdown";
import type { BodySection } from "#tools/planning/drafts/types";

export function splitBodySections(body: string): readonly BodySection[] {
  return splitSections(body.replaceAll("\r\n", "\n"), 2).map(
    ({ name, source }) => {
      return { name, lines: source.split("\n") };
    },
  );
}
