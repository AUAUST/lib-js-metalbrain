import { recordKinds } from "#tools/records/kinds/constants";
import { createLogKind } from "#tools/records/logs";
import {
  findNamespaceViolations,
  throwViolations,
  type RecordKind,
} from "#tools/records/store";
import type { LogDeclaration } from "#instructions";

/**
 * Metalbrain's own record kinds, then those `declarations` state.
 *
 * @throws {Error} When a declaration takes the name or prefix of another log,
 * a name of `reserved`, or keeps its entries at one of its paths, naming the
 * package contributing it.
 */
export function listRecordKinds(
  declarations: readonly {
    readonly declaration: LogDeclaration;
    /**
     * The package declaring it, unless the config does.
     */
    readonly contributor?: string | undefined;
  }[],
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
  const declared = declarations.map(({ declaration, contributor }) => {
    return { kind: createLogKind(declaration), contributor };
  });

  const names = new Set<string>(recordKinds.map(({ name }) => name));

  const violations = declared.flatMap(({ kind, contributor }) => {
    const { name, location } = kind;

    const path = "directory" in location ? location.directory : location.file;

    const faults = [
      ...(names.has(name)
        ? [`The name "${name}" is already another log's`]
        : []),
      ...(reserved.names.includes(name)
        ? [`The name "${name}" is already a command's`]
        : []),
      ...(reserved.paths.some((kept) => kept.replace(/\/$/u, "") === path)
        ? [`A log would keep its entries in ${path}, already in use`]
        : []),
    ];

    names.add(name);

    return contributor === undefined
      ? faults
      : faults.map((fault) => `${fault}, declared by ${contributor}`);
  });

  throwViolations("Logs are declared under what is already taken:", [
    ...violations,
    ...findNamespaceViolations([
      ...recordKinds,
      ...declared.map(({ kind: { name, namespace }, contributor }) => {
        return {
          name,
          namespace,
          contributor,
        };
      }),
    ]),
  ]);

  return [...recordKinds, ...declared.map(({ kind }) => kind)];
}
