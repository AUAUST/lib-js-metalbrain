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
 * @throws {Error} When a declaration takes the name or prefix of another log, a
 * name of `reserved`, or keeps its entries at one of its paths.
 */
export function listRecordKinds(
  declarations: readonly LogDeclaration[],
  reserved: {
    /**
     * The commands that are no log's.
     */
    readonly names: readonly string[];
    /**
     * The files and directories kept for something else.
     */
    readonly paths: readonly string[];
  },
): readonly RecordKind[] {
  const declared = declarations.map(createLogKind);

  const kinds: readonly RecordKind[] = [...recordKinds, ...declared];

  const names = kinds.map(({ name }) => name);

  throwViolations("Logs are declared under what is already taken:", [
    ...names
      .filter((name, index) => names.indexOf(name) !== index)
      .map((name) => `The name "${name}" is already another log's`),
    ...declared
      .filter(({ name }) => reserved.names.includes(name))
      .map(({ name }) => `The name "${name}" is already a command's`),
    ...declared
      .map(({ location }) => {
        return "directory" in location ? location.directory : location.file;
      })
      .filter((path) => {
        return reserved.paths.some((kept) => kept.replace(/\/$/u, "") === path);
      })
      .map((path) => `A log would keep its entries in ${path}, already in use`),
    ...findNamespaceViolations(kinds),
  ]);

  return kinds;
}
