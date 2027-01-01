import { countWords } from "#foundation/markdown";
import { descriptionWords, titleWords } from "#instructions/constants";
import type { InstructionDefinition } from "#instructions/form/types";

/**
 * The title and description of `definition` holding more words than its kind
 * may, for the check of whoever wrote them alone: a project using a package
 * cannot shorten its texts.
 */
export function listOverruns(
  definition: InstructionDefinition,
): readonly string[] {
  const { kind, name, description } = definition;

  const fields = [
    {
      field: "title",
      text: "title" in definition ? definition.title : "",
      cap: titleWords,
    },
    {
      field: "description",
      text: description,
      cap: descriptionWords[kind],
    },
  ];

  return fields
    .map((measured) => {
      return { ...measured, words: countWords(measured.text) };
    })
    .filter(({ words, cap }) => words > cap)
    .map(({ field, words, cap }) => {
      return `${kind} "${name}": \`${field}\` holds ${words} words, over ${cap}; shorten it`;
    });
}
