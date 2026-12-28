import { findRecordEntryViolations } from "#tools/records/store/operations/findRecordEntryViolations.ts";
import { readRecordGroups } from "#tools/records/store/operations/readRecordGroups.ts";
import { formatSchemaIssues } from "#tools/records/store/utils/formatSchemaIssues.ts";
import type { Filesystem } from "#project/files";
import type {
  RecordGroup,
  RecordKind,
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
 * Each departure of the group files of `kind` from its schema: an unparsable
 * file, a group key or value of the wrong form, an ID another entry holds, a tap
 * naming no entry of its group, a relation naming no entry, and each departure
 * `findRecordEntryViolations` finds in an entry.
 */
export async function findRecordViolations(
  filesystem: Filesystem,
  kind: RecordKind,
  options: RecordWriteOptions,
): Promise<string[]> {
  const violations: string[] = [];

  const owners = new Map<string, string>();

  const groups = await readRecordGroups(filesystem, kind);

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

  return [...violations, ...listDanglingRelations(kind, groups, owners)];
}
