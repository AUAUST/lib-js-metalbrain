import { findNamedRecordKind } from "#tools/records/kinds/utils/findNamedRecordKind.ts";
import { findRecordKind } from "#tools/records/kinds/utils/findRecordKind.ts";
import type { RecordKind } from "#tools/records/store";

/**
 * The one of `kinds` holding the entry each given ID names: the kind `name`
 * names for every ID when given, so an ID of another kind fails, otherwise the
 * kind `findRecordKind` reads from the ID.
 *
 * @throws {Error} When `name` names none of `kinds`.
 */
export function createRecordKindResolver(
  kinds: readonly RecordKind[],
  name: string | undefined,
): (given: string) => RecordKind {
  const named = name === undefined
    ? undefined
    : findNamedRecordKind(kinds, name);

  return (given) => {
    return named ?? findRecordKind(kinds, given);
  };
}
