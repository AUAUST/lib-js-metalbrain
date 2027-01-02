import { findRecordEntryViolations } from "#tools/records/store/operations/findRecordEntryViolations.ts";
import { readRecordGroups } from "#tools/records/store/operations/readRecordGroups.ts";
import { formatRecordIndex } from "#tools/records/store/utils/formatRecordIndex.ts";
import { formatSchemaIssues } from "#tools/records/store/utils/formatSchemaIssues.ts";
import { resolveRecordIndex } from "#tools/records/store/utils/resolveRecordIndex.ts";
import type { Filesystem } from "#project/files";
import type {
  RecordGroup,
  RecordKind,
  RecordOptionsLoader,
  RecordWriteOptions,
} from "#tools/records/store/types";

function listDanglingRelations(
  kind: RecordKind,
  groups: readonly RecordGroup[],
  owners: ReadonlyMap<string, string>,
): string[] {
  return groups.flatMap((group) => {
    if (group.kind === "invalid") {
      return [];
    }

    return group.entries.flatMap((read) => {
      if (!read.valid) {
        return [];
      }

      const {
        entry: { id },
        related = [],
      } = read;

      return related
        .filter((other) => !owners.has(other))
        .map((other) => {
          return `${group.file}: entry ${id}: related to no entry ${other}: remove it with \`pnpm metalbrain ${kind.name} unrelate ${id} ${other}\``;
        });
    });
  });
}

/**
 * The departure of the index of `kind` from what `groups` generate, an unparsable
 * one included; none while it is missing, as a sync leaves it, or a group is
 * invalid, as its content cannot be told.
 */
async function findIndexViolations(
  filesystem: Filesystem,
  kind: RecordKind,
  groups: readonly RecordGroup[],
): Promise<string[]> {
  const file = resolveRecordIndex(kind);

  if (file === undefined || groups.some((group) => group.kind === "invalid")) {
    return [];
  }

  const content = await filesystem.read(file);

  if (content === undefined || content === formatRecordIndex(kind, groups)) {
    return [];
  }

  return [
    `${file}: departs from the ${kind.name} files it is generated from; every ${kind.name} write and the project sync regenerate it`,
  ];
}

/**
 * Each departure of the group files of `kind` from its schema, those
 * `findRecordEntryViolations` finds in an entry included, and of its index from
 * them; adds the entries' IDs to `owners`, each with the file holding it.
 */
async function findKindViolations(
  filesystem: Filesystem,
  kind: RecordKind,
  groups: readonly RecordGroup[],
  owners: Map<string, string>,
  options: RecordWriteOptions,
): Promise<string[]> {
  const violations: string[] = [];

  for (const group of groups) {
    const { file } = group;

    if (group.kind === "invalid") {
      violations.push(`${file}: invalid YAML: ${String(group.error)}`);

      continue;
    }

    if (group.issues.length > 0) {
      violations.push(...formatSchemaIssues(file, group.issues));

      continue;
    }

    for (const [index, entry] of group.entries.entries()) {
      const subject = `${file}: entry ${entry.loose.id ?? `#${index + 1}`}`;

      if (entry.valid) {
        const owner = owners.get(entry.entry.id);

        if (owner === undefined) {
          owners.set(entry.entry.id, file);
        } else {
          violations.push(
            `${subject}: ID already held by an entry of ${owner}`,
          );
        }
      }

      violations.push(
        ...(await findRecordEntryViolations(
          filesystem,
          kind,
          subject,
          entry,
          options,
        )),
      );
    }

    const ids = new Set(group.entries.map(({ loose }) => loose.id));

    for (const { id, at } of group.taps) {
      if (!ids.has(id)) {
        violations.push(`${file}: the tap of ${at} names no entry ${id} here`);
      }
    }
  }

  return [
    ...violations,
    ...(await findIndexViolations(filesystem, kind, groups)),
  ];
}

/**
 * What `findKindViolations` finds in each of `kinds`, an ID two entries hold
 * whatever their logs, and each relation naming no entry of any.
 */
export async function findRecordViolations(
  filesystem: Filesystem,
  kinds: readonly RecordKind[],
  optionsOf: RecordOptionsLoader,
): Promise<string[]> {
  const owners = new Map<string, string>();

  const read = await Promise.all(
    kinds.map(async (kind) => {
      return { kind, groups: await readRecordGroups(filesystem, kind) };
    }),
  );

  const violations: string[] = [];

  for (const { kind, groups } of read) {
    violations.push(
      ...(await findKindViolations(
        filesystem,
        kind,
        groups,
        owners,
        await optionsOf(kind),
      )),
    );
  }

  return [
    ...violations,
    ...read.flatMap(({ kind, groups }) => {
      return listDanglingRelations(kind, groups, owners);
    }),
  ];
}
