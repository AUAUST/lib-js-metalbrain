import { stringify } from "yaml";

import { capitalize } from "@auaust/toolkit/string";

import {
  recordFileExtension,
  recordIndexName,
} from "#tools/records/store/constants";
import { writeRecordIndex } from "#tools/records/store/operations/writeRecordIndex.ts";
import { formatSchemaIssues } from "#tools/records/store/utils/formatSchemaIssues.ts";
import { parseRecordGroup } from "#tools/records/store/utils/parseRecordGroup.ts";
import { throwViolations } from "#tools/records/store/utils/throwViolations.ts";
import type { Filesystem } from "#project/files";
import type { DisclosurePolicy } from "#project/texts";
import type { GroupedRecordKind } from "#tools/records/store/types";
import type { File } from "#types";

const groupNamePattern = /^[a-z\d]+(?:-[a-z\d]+)*$/u;

/**
 * Stages the `kind` group file `<name>.yml` with `purpose` and no entries, then
 * regenerates the kind's index.
 *
 * @throws {Error} When `name` is no lowercase dash-separated name, names the
 * index, or a file already holds it, or `purpose` breaks the kind's schema or
 * references what `disclosure` refuses.
 */
export async function createRecordGroup(
  filesystem: Filesystem,
  kind: GroupedRecordKind,
  name: string,
  purpose: string,
  disclosure: DisclosurePolicy,
): Promise<File> {
  const subject = `${capitalize(kind.name)} category "${name}"`;

  if (!groupNamePattern.test(name)) {
    throw new Error(
      `${subject}: expected lowercase words joined by dashes, naming the dependency family or subsystem it owns`,
    );
  }

  if (name === recordIndexName) {
    throw new Error(`${subject} names the generated ${kind.name} index`);
  }

  const file = `${kind.location.directory}/${name}${recordFileExtension}` satisfies File;

  if (await filesystem.exists(file)) {
    throw new Error(`${subject} already exists: ${file}`);
  }

  const content = stringify({ purpose, entries: [] }, { lineWidth: 0 });

  const group = parseRecordGroup(kind, content);

  if (group.kind === "invalid") {
    throw new Error(`${file}: invalid YAML: ${String(group.error)}`);
  }

  throwViolations(
    `${subject} departs from the ${kind.name} file schema:`,
    formatSchemaIssues(file, group.issues),
  );

  const refusal = await disclosure.findRefusal(`${subject}: purpose`, {
    text: purpose,
  });

  if (refusal !== undefined) {
    throw new Error(refusal);
  }

  await filesystem.write(file, content);

  await writeRecordIndex(filesystem, kind);

  return file;
}
