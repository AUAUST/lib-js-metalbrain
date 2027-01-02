import {
  checkEntrySections,
  listSectionEntries,
} from "#tools/planning/contract";
import type { PartPlace } from "#tools/planning/drafts/types";

type Ending = "note" | "disproven" | undefined;

/**
 * `text` as the entry `number` of the list at `place`.
 *
 * @throws {Error} When it is over its cap, or not one entry ending as `ending`.
 */
export function renderPart(
  { section, where }: PartPlace,
  number: number,
  text: string,
  ending?: Ending,
): string {
  const marker = `${number}. `;

  const source = text
    .trim()
    .split("\n")
    .map((line, index) => {
      return index === 0
        ? `${marker}${line}`
        : `${line === "" ? "" : " ".repeat(marker.length)}${line}`;
    })
    .join("\n");

  const entries = listSectionEntries(section, source);

  const [entry] = entries;

  if (
    text.trim() === "" ||
    entries.length !== 1 ||
    entry?.end !== source.length ||
    entry.ending?.kind !== ending
  ) {
    throw new Error(
      ending === undefined
        ? `${where} ${number} takes the text of one entry, neither empty nor struck: \`remove\` and \`disprove\` strike it`
        : `\`${text}\` cannot end ${where} ${number}: write its words on one line, without \`~~\``,
    );
  }

  const findings = checkEntrySections({
    sections: [{ name: section, content: source }],
  });

  if (findings.length > 0) {
    throw new Error(findings.map(({ message }) => message).join("\n"));
  }

  return source;
}
