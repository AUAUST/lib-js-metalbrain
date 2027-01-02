/**
 * @throws {Error} When `text` is no part's number.
 */
export function readPartNumber(text: string): number {
  if (!/^[1-9]\d*$/.test(text)) {
    throw new Error(`\`${text}\` is not a part's number, such as \`3\``);
  }

  return Number(text);
}
