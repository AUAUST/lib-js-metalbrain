import { parseRecordId, type RecordKind } from "#tools/records/store";

/**
 * The one of `kinds` whose namespace opens the entry ID `id`.
 *
 * @throws {Error} When `id` has no entry ID's form or no kind declares
 * its namespace.
 */
export function findRecordKind(
  kinds: readonly RecordKind[],
  id: string,
): RecordKind {
  const namespace = parseRecordId(id)?.namespace;

  const kind = kinds.find((candidate) => {
    return candidate.namespace === namespace;
  });

  if (kind === undefined) {
    throw new Error(
      `"${id}": expected an entry ID as <namespace>-xxxxxx, 6 hex characters, its namespace one of ${kinds
        .map((candidate) => `${candidate.namespace} (${candidate.name})`)
        .join(", ")}`,
    );
  }

  return kind;
}
