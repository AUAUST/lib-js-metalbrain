import { findRecordEntryViolations } from "#metalbrain/records/operations/findRecordEntryViolations.ts";
import { findUncitableRecordTexts } from "#metalbrain/records/operations/findUncitableRecordTexts.ts";
import { listAddedTexts } from "#metalbrain/records/operations/listAddedTexts.ts";
import { formatRecordDocument } from "#metalbrain/records/utils/formatRecordDocument.ts";
import { formatSchemaIssues } from "#metalbrain/records/utils/formatSchemaIssues.ts";
import { formatUncitableCitations } from "#metalbrain/records/utils/formatUncitableCitations.ts";
import { parseRecordGroup } from "#metalbrain/records/utils/parseRecordGroup.ts";
import { throwViolations } from "#metalbrain/records/utils/throwViolations.ts";
import type { Filesystem } from "#metalbrain/files";
import type {
  RecordDocument,
  RecordKind,
  RecordWriteOptions,
} from "#metalbrain/records/types";

/**
 * Stages `record`'s group file once the group and its entry `id`, which an edit
 * just wrote, pass the kind's schema, leaving the index as it is. Given the sites
 * the edit has `rewritten`, it checks no other site of the entry.
 *
 * @throws {Error} When the group or that entry would break the kind's schema,
 * or the entry or the `addition` this edit makes beside its fields cites what
 * `citations` finds uncitable, or what the edit adds references what `disclosure`
 * refuses, staging nothing.
 */
export async function writeRecordDocument(
  filesystem: Filesystem,
  kind: RecordKind,
  { file, document }: RecordDocument,
  {
    id,
    addition,
    rewritten,
    ...options
  }: {
    id: string;
    addition?: { readonly name: string; readonly text: string };
    rewritten?: ReadonlySet<string>;
  } & RecordWriteOptions,
): Promise<void> {
  const content = formatRecordDocument(document);

  const parsed = parseRecordGroup(kind, content);

  if (parsed.kind === "invalid") {
    throw new Error(`${file}: invalid YAML: ${String(parsed.error)}`);
  }

  const written = parsed.entries.find(({ loose }) => loose.id === id);

  if (written === undefined) {
    throw new Error(`${file}: the entry ${id} did not read back`);
  }

  const subject = `${file}: entry ${id}`;

  const { citations, disclosure } = options;

  const refused = written.valid
    ? await findUncitableRecordTexts(
        filesystem,
        kind,
        citations,
        subject,
        written.entry,
      )
    : [];

  const added = addition === undefined
    ? []
    : await citations.findUncitableCitations(addition.text);

  if (addition !== undefined && added.length > 0) {
    refused.push(
      formatUncitableCitations(
        `${subject}: ${addition.name}`,
        added,
        citations.lastingOption,
      ),
    );
  }

  const refusal = written.valid
    ? await disclosure.findRefusal(subject, {
        text: [
          ...(await listAddedTexts(filesystem, kind, file, written.entry)),
          addition?.text ?? "",
        ].join("\n"),
      })
    : undefined;

  if (refusal !== undefined) {
    refused.push(refusal);
  }

  throwViolations(
    `The entry would break the rules of the ${kind.name} records, so nothing was written:`,
    [
      ...formatSchemaIssues(file, parsed.issues),
      ...(await findRecordEntryViolations(
        filesystem,
        kind,
        subject,
        written,
        options,
        rewritten,
      )),
      ...refused,
    ],
  );

  await filesystem.write(file, content);
}
