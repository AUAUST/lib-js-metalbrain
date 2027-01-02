const numberPattern = /^(\d+)([.)])/;

/**
 * The source of an entry under another number, what it nests kept inside it.
 */
export function renumberEntry(source: string, number: number): string {
  const match = numberPattern.exec(source);

  if (match === null) {
    return source;
  }

  const [marker, , delimiter = "."] = match;

  const next = `${number}${delimiter}`;

  const [first = "", ...rest] = source.slice(marker.length).split("\n");

  const padding = " ".repeat(
    next.length > marker.length ? next.length - marker.length : 0,
  );

  return [
    `${next}${first}`,
    ...rest.map((line) => {
      return line === "" ? line : `${padding}${line}`;
    }),
  ].join("\n");
}
