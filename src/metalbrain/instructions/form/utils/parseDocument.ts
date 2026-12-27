import type { DocumentNode } from "#metalbrain/instructions/form/types";

const tag = /\{\{([#^/]?)([a-z][\w-]*)\}\}/giu;

interface OpenRegion {
  readonly name: string;
  readonly inverted: boolean;
  readonly children: DocumentNode[];
}

/**
 * Splits a text into its slots, its regions and what lies between.
 *
 * @throws {Error} A region is left open, or closed where another is open.
 */
export function parseDocument(source: string): readonly DocumentNode[] {
  const root: DocumentNode[] = [];
  const open: OpenRegion[] = [];

  let position = 0;

  function append(...nodes: readonly DocumentNode[]) {
    (open.at(-1)?.children ?? root).push(...nodes);
  }

  for (const match of source.matchAll(tag)) {
    const [written, sigil = "", name = ""] = match;
    const end = match.index + written.length;

    append({ kind: "text", text: source.slice(position, match.index) });

    position = end;

    if (sigil === "") {
      append({ kind: "slot", name });

      continue;
    }

    const isAlone = (
      /(?:^|\n)[^\S\n]*$/u.test(source.slice(0, match.index)) &&
      /^[^\S\n]*(?:\n|$)/u.test(source.slice(end))
    );

    const seam: readonly DocumentNode[] = isAlone ? [{ kind: "seam" }] : [];

    if (sigil !== "/") {
      append(...seam);

      open.push({
        name,
        inverted: sigil === "^",
        children: [],
      });

      continue;
    }

    const region = open.pop();

    if (region?.name !== name) {
      throw new Error(
        region === undefined
          ? `${written} closes no region`
          : `${written} closes the region "${region.name}"`,
      );
    }

    append({ kind: "region", ...region }, ...seam);
  }

  const [unclosed] = open;

  if (unclosed !== undefined) {
    throw new Error(`the region "${unclosed.name}" is never closed`);
  }

  append({ kind: "text", text: source.slice(position) });

  return root;
}
