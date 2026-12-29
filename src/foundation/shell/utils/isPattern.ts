import type { WordPart } from "sh-syntax";

function hasGlob(part: WordPart) {
  return (
    part.type === "ExtGlob" ||
    (part.type === "Lit" && /[*?[]/.test(part.value.replaceAll(/\\./gs, "")))
  );
}

export function isPattern(parts: readonly WordPart[]) {
  const [first, ...others] = parts;

  if (first?.type === "Lit" && first.value === "[" && others.length === 0) {
    return false;
  }

  return parts.some(hasGlob);
}
