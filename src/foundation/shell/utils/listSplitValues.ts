import type { Word } from "sh-syntax";

import { isArray } from "@auaust/toolkit";

import { isNode } from "#foundation/shell/utils/isNode.ts";
import { readLiteral } from "#foundation/shell/utils/readLiteral.ts";
import type { SplitValue } from "#foundation/shell/types";

function readSplitValue(name: string | undefined, word: Word | null) {
  const value = word === null
    ? undefined
    : readLiteral(word.parts, false, new Map());

  return name !== undefined && value !== undefined && /\s/.test(value)
    ? [{ name, value }]
    : [];
}

// @debt only literal values are listed: one built by `+=`, `read`, `printf -v` or from another variable stays unread, though Bash splits it too
/**
 * Lists the literal values holding whitespace that the assignments and `for`
 * loops anywhere in `node` give their variables.
 */
export function listSplitValues(node: unknown): readonly SplitValue[] {
  if (isArray(node)) {
    return node.flatMap(listSplitValues);
  }

  if (!isNode(node)) {
    return [];
  }

  const own = node.type === "Assign"
    ? readSplitValue(node.name?.value, node.value ?? null)
    : node.type === "ForClause" && node.loop?.type === "WordIter"
      ? readLoopValues(node.loop)
      : [];

  return [...own, ...Object.values(node).flatMap(listSplitValues)];
}

function readLoopValues({
  name,
  items,
}: {
  readonly name: { readonly value: string } | null;
  readonly items: readonly Word[];
}) {
  return items.flatMap((item) => readSplitValue(name?.value, item));
}
