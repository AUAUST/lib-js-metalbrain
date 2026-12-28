/**
 * Whether a shell command holds one of `words` as a program name or a
 * whole argument.
 */
export function holdsTrapWord(
  command: string,
  words: readonly string[],
): boolean {
  if (words.length === 0) {
    return false;
  }

  const alternatives = words.map((word) => RegExp.escape(word)).join("|");

  return new RegExp(String.raw`(?<![\w.-])(?:${alternatives})(?![\w./-])`).test(
    command,
  );
}
