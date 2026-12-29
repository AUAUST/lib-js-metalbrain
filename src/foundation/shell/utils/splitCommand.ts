import type { Word, WordPart } from "sh-syntax";

import { readLiteral } from "#foundation/shell/utils/readLiteral.ts";
import { readPlainParameter } from "#foundation/shell/utils/readPlainParameter.ts";
import type { ShellWord, SplitValue } from "#foundation/shell/types";

/**
 * The words Bash splits `parts` into, their unquoted variables read from `values`;
 * `undefined` when none is, or when another part is not static.
 */
function splitWord(
  parts: readonly WordPart[],
  values: ReadonlyMap<string, string>,
): readonly string[] | undefined {
  const words = [""];

  let split = false;

  for (const part of parts) {
    const name = part.type === "ParamExp"
      ? readPlainParameter(part)
      : undefined;

    const value = name === undefined ? undefined : values.get(name);
    const text = value ?? readLiteral([part], false, values);

    if (text === undefined) {
      return;
    }

    const [
      first = "",
      ...others
    ] = value === undefined ? [text] : text.split(/\s+/);

    split ||= value !== undefined;
    words.push(`${words.pop() ?? ""}${first}`, ...others);
  }

  return split ? words.filter((word) => word !== "") : undefined;
}

/**
 * The words of a command holding `args` once Bash splits its unquoted variables,
 * one reading for each of `splitValues` it may read, `readWord` giving the others.
 */
export function splitCommand(
  args: readonly Word[],
  splitValues: readonly SplitValue[],
  readWord: (word: Word) => ShellWord,
): readonly (readonly ShellWord[])[] {
  const names = new Set(
    args.flatMap(({ parts }) => {
      return parts.map((part) => {
        return part.type === "ParamExp" ? readPlainParameter(part) : undefined;
      });
    }),
  );

  const read = splitValues.filter(({ name }) => names.has(name));

  return read.flatMap(({ name, value }) => {
    const values = new Map(read.map((other) => [other.name, other.value]));

    values.set(name, value);

    const splits = args.map(({ parts }) => splitWord(parts, values));

    if (splits.every((split) => split === undefined)) {
      return [];
    }

    return [
      args.flatMap((word, index): readonly ShellWord[] => {
        return (
          splits[index]?.map((text) => {
            return { kind: "literal", text };
          }) ?? [readWord(word)]
        );
      }),
    ];
  });
}
