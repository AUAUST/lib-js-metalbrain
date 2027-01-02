import type { RecordKind } from "#tools/records/store";

/**
 * The one of `kinds` named `name`, as in `pnpm metalbrain <name> …`.
 *
 * @throws {Error} When no record kind holds `name`.
 */
export function findNamedRecordKind(
  kinds: readonly RecordKind[],
  name: string,
): RecordKind {
  const kind = kinds.find((candidate) => candidate.name === name);

  if (kind === undefined) {
    throw new Error(
      `No record kind "${name}": expected one of ${kinds
        .map((candidate) => candidate.name)
        .join(", ")}`,
    );
  }

  return kind;
}
