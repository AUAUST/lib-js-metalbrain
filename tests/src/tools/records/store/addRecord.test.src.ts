import { describe, expect, test } from "vitest";

import { createStagingFilesystem } from "#project/changes";
import { citeAnything } from "#tests/doubles/citeAnything.ts";
import { discloseAnything } from "#tests/doubles/discloseAnything.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import {
  addRecord,
  createRecordGroup,
  readRecordGroups,
  type GroupedRecordKind,
} from "#tools/records/store";
import { updateRecord } from "#tools/records/store/operations/updateRecord.ts";

const notes = {
  name: "notes",
  namespace: "NT",
  purpose: "Tool notes.",
  location: {
    directory: ".ai/notes",
  },
  fields: {
    subject: { type: "text", description: "the subject" },
    tried: { type: "detail", description: "what was tried" },
  },
  detailLimit: 1,
  wordCap: "note",
} as const satisfies GroupedRecordKind;

describe("record core", () => {
  test("judges only what a write adds against the disclosure policy", async () => {
    const filesystem = createStagingFilesystem(createTemporaryProject({}).root);

    await createRecordGroup(
      filesystem,
      notes,
      "tools",
      "Tool notes.",
      discloseAnything,
    );

    const options = {
      wordCap: 50,
      citations: citeAnything,
      disclosure: discloseAnything,
    };

    const id = await addRecord(
      filesystem,
      [notes],
      notes,
      "tools",
      { subject: "Seen in acme/app", tried: ["one"] },
      options,
    );

    const refusing = {
      ...options,
      disclosure: {
        ...discloseAnything,
        findRefusal: (_subject: string, { text = "" }: { text?: string }) => {
          return Promise.resolve(
            text.includes("acme/app") ? "refused" : undefined,
          );
        },
      },
    };

    await updateRecord(
      filesystem,
      [notes],
      id,
      {
        values: { tried: ["two"] },
        unset: [],
      },
      () => Promise.resolve(refusing),
    );

    await expect(
      updateRecord(
        filesystem,
        [notes],
        id,
        {
          values: { tried: ["acme/app"] },
          unset: [],
        },
        () => Promise.resolve(refusing),
      ),
    ).rejects.toThrow("refused");

    await expect(
      createRecordGroup(
        filesystem,
        notes,
        "sites",
        "Notes of acme/app.",
        refusing.disclosure,
      ),
    ).rejects.toThrow("refused");
  });

  test("stores and lists an entry of a kind declaring no storage code", async () => {
    const project = createTemporaryProject({});

    const filesystem = createStagingFilesystem(project.root);

    await createRecordGroup(
      filesystem,
      notes,
      "tools",
      "Tool notes.",
      discloseAnything,
    );

    const id = await addRecord(
      filesystem,
      [notes],
      notes,
      "tools",
      {
        subject: "A note",
        tried: ["one"],
      },
      {
        wordCap: 50,
        citations: citeAnything,
        disclosure: discloseAnything,
      },
    );

    expect(id).toMatch(/^NT-[\da-f]{6}$/u);

    const [group] = await readRecordGroups(filesystem, notes);

    expect(group).toMatchObject({
      name: "tools",
      kind: "parsed",
      entries: [
        {
          valid: true,
          entry: {
            id,
            subject: "A note",
            tried: "one",
          },
        },
      ],
    });
  });
});
