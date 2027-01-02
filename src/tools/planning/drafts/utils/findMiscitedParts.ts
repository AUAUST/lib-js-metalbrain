import { toDraftReference } from "#foundation/references";
import { chainSeparator } from "#tools/planning/contract/constants";
import type {
  PublishedDraft,
  RenumberedEntry,
} from "#tools/planning/drafts/types";

function escape(text: string) {
  return text.replaceAll(/[$()*+.?[\\\]^{|}]/g, String.raw`\$&`);
}

/**
 * One message per text of `drafts` citing a part of `stem` by the number the
 * merge took from it.
 */
export function findMiscitedParts(
  stem: string,
  renumbered: readonly RenumberedEntry[],
  drafts: readonly PublishedDraft[],
): readonly string[] {
  return renumbered.flatMap(({ where, from, to }) => {
    const [section = where] = where.split(chainSeparator);

    const part = String.raw`\b${escape(section.slice(0, -1))}s?(?:${escape(where.slice(section.length))})? ${from}\b`;

    const reference = escape(toDraftReference(stem));

    return drafts
      .filter((draft) => {
        const pattern = draft.stem === stem
          ? new RegExp(`${part}(?! of #)`, "i")
          : new RegExp(String.raw`${part} of ${reference}(?!\d)`, "i");

        return pattern.test(draft.draft.body);
      })
      .map((draft) => {
        return `${draft.stem}: cites ${where} ${from} of ${stem}, which GitHub gave to another part since the claim: cite ${to}`;
      });
  });
}
