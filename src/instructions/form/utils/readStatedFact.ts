import type { DocumentHost } from "#instructions/form/ports";
import type { FactPart } from "#instructions/form/types";
import type { FactValue } from "#project/profile";

/**
 * What the project states of a fact, none when it is unstated or empty.
 *
 * @throws {Error} The fact or one of its arguments is unknown.
 */
export function readStatedFact(
  fact: FactPart,
  host: Pick<DocumentHost, "findFact" | "readFact">,
): FactValue | undefined {
  if (host.findFact(fact) === undefined) {
    throw new Error(`Unknown fact "${fact.name}" of ${fact.package}`);
  }

  const value = host.readFact(fact);

  return value === undefined || value.length === 0 ? undefined : value;
}
