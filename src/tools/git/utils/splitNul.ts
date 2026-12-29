/**
 * The entries of a git `output` printed with `-z`.
 */
export function splitNul(output: string): string[] {
  return output.split("\0").filter((entry) => entry !== "");
}
