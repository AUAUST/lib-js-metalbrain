/**
 * Whether one of the `patterns` of `sandbox.excludedCommands` covers the simple
 * command `text`: whole, by a prefix ending in ` *` or `:*`, or by wildcards.
 */
export function isExcludedCommand(
  text: string,
  patterns: readonly string[],
): boolean {
  return patterns.some((pattern) => {
    const prefix = /^(?<prefix>.*?)(?: |:)\*$/s.exec(pattern)?.groups?.prefix;

    const source = (prefix ?? pattern)
      .split("*")
      .map((part) => RegExp.escape(part))
      .join(".*");

    return new RegExp(
      `^${source}${prefix === undefined ? "" : String.raw`(?:\s.*)?`}$`,
      "s",
    ).test(text);
  });
}
