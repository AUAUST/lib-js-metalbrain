import { debtMarker } from "#tools/records/debt/constants";

const pattern = new RegExp(
  String.raw`(?:\/\/|\/\*+|^\s*\*|#|<!--)\s*${debtMarker}\s+(\S.*?)\s*(?:\*\/|-->)?\s*$`,
  "u",
);

/**
 * The statement of the debt marker a comment opens with on `line`, a line of any
 * language's code; `undefined` when it holds none.
 */
export function readDebtLine(line: string): string | undefined {
  return pattern.exec(line)?.[1];
}
