import type { DocumentPiece } from "#metalbrain/instructions/form/types";

const listItem = /^\s*(?:([-*+])|\d+[.)])\s/u;
const itemPrefix = /^\s*(?:(?:[-*+]|\d+[.)])\s+)?$/u;

function readMarker(block: string): string | undefined {
  const match = listItem.exec(block);

  return match === null ? undefined : (match[1] ?? "ordered");
}

function joinSeam(before: string, after: string, isPlaced: boolean): string {
  const head = before.trimEnd();
  const tail = after.replace(/^(?:[^\S\n]*\n)+/u, "");

  if (head === "") {
    return tail;
  }

  if (tail.trim() === "") {
    return after.split("\n").length > 2 ? before + after : before;
  }

  const isTight = (
    !/\n[^\S\n]*\n/u.test(before.slice(head.length)) &&
    !/^[^\S\n]*\n[^\S\n]*\n/u.test(after)
  );

  const block = head.slice(head.lastIndexOf("\n\n") + 1).trimStart();

  const marker = (
    readMarker(block.slice(block.lastIndexOf("\n") + 1)) ?? readMarker(block)
  );

  const isList = (
    !isPlaced && marker !== undefined && marker === readMarker(tail)
  );

  return `${head}${isTight || isList ? "\n" : "\n\n"}${tail}`;
}

function indentLines(text: string, prefix: string, isRepeated: boolean) {
  if (!itemPrefix.test(prefix)) {
    return text;
  }

  const lead = isRepeated ? prefix : " ".repeat(prefix.length);

  return text
    .split("\n")
    .map((line, index) => {
      return index === 0 || line === "" ? line : lead + line;
    })
    .join("\n");
}

/**
 * The text its pieces form: a list runs on through a seam between two of its
 * items, unless a filling standing on its own ends it, and a filling of several
 * lines keeps the indentation of its slot.
 */
export function joinPieces(pieces: readonly DocumentPiece[]): string {
  let text = "";
  let isSeam = false;
  let isPlaced = false;

  for (const piece of pieces) {
    if (piece.kind === "seam") {
      isSeam = true;

      continue;
    }

    const prefix = isSeam ? "" : text.slice(text.lastIndexOf("\n") + 1);

    const added: string = piece.kind === "text"
      ? piece.text
      : indentLines(piece.text, prefix, piece.items);

    if (isSeam) {
      text = joinSeam(text, added, isPlaced);
      isSeam = added.trim() === "";
    } else {
      text += added;
    }

    if (added.trim() !== "") {
      isPlaced = piece.kind === "fill" && prefix === "";
    }
  }

  return text.trim();
}
