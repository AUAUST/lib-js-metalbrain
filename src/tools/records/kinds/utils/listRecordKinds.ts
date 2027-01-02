import { recordKinds } from "#tools/records/kinds/constants";
import { createLogKind, type LogDeclaration } from "#tools/records/logs";
import {
  findNamespaceViolations,
  throwViolations,
  type RecordKind,
} from "#tools/records/store";

/**
 * Metalbrain's own record kinds, then those `declarations` state.
 *
 * @throws {Error} When a declaration takes the name or prefix of another log.
 */
export function listRecordKinds(
  declarations: readonly LogDeclaration[] = [],
): readonly RecordKind[] {
  const kinds: readonly RecordKind[] = [
    ...recordKinds,
    ...declarations.map(createLogKind),
  ];

  const names = kinds.map(({ name }) => name);

  throwViolations("Logs are declared under what another holds:", [
    ...names
      .filter((name, index) => names.indexOf(name) !== index)
      .map((name) => `The name "${name}" is already another log's`),
    ...findNamespaceViolations(kinds),
  ]);

  return kinds;
}
