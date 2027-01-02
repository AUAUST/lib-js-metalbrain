import { splitSections } from "#foundation/markdown";
import { listSectionEntries } from "#tools/planning/contract";
import { entrySections } from "#tools/planning/contract/constants";

function omitSectionNotes(name: string, source: string) {
  const notes = listSectionEntries(name, source).filter(({ ending }) => {
    return ending?.kind === "note";
  });

  if (notes.length === 0) {
    return source;
  }

  let text = "";
  let from = 0;

  for (const { start, end } of notes) {
    text += source.slice(from, start);
    from = source[end] === "\n" ? end + 1 : end;
  }

  text += source.slice(from);

  const numbers = notes
    .map(({ number }) => {
      return number ?? "unnumbered";
    })
    .join(", ");

  return text.replace(/^.*$/m, (heading) => {
    return `${heading}\n\nNotes of removed entries omitted, printed by --notes: ${numbers}`;
  });
}

/**
 * `body` without the notes its removed entries left, their numbers stated under
 * their section's heading.
 */
export function omitEntryNotes(body: string): string {
  return splitSections(body, 2)
    .filter(({ name, source }) => {
      return name !== undefined || source !== "";
    })
    .map(({ name = "", source }) => {
      return name in entrySections ? omitSectionNotes(name, source) : source;
    })
    .join("\n");
}
