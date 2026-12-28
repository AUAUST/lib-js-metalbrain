import { listInlineCode } from "#foundation/markdown";
import { splitCitedPath } from "#metalbrain/texts/utils/splitCitedPath.ts";

const pathShape = /^[.~/]|\//u;

const globCharacter = /[*?[\]{}]/u;

/**
 * The path each inline code span of `text` cites, by the span's content: one
 * shaped as a path, without glob characters, read without its line suffix.
 */
export function listCitations(text: string): ReadonlyMap<string, string> {
  const citations = new Map<string, string>();

  for (const span of listInlineCode(text)) {
    const { path } = splitCitedPath(span);

    if (pathShape.test(path) && !globCharacter.test(path)) {
      citations.set(span, path);
    }
  }

  return citations;
}
