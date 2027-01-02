import { describe, expect, test } from "vitest";

import { createStagingFilesystem } from "#project/changes";
import { citeAnything } from "#tests/doubles/citeAnything.ts";
import { discloseAnything } from "#tests/doubles/discloseAnything.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { friction } from "#tools/records/logs/constants";
import {
  addRecord,
  closeRecords,
  createRecordGroup,
  listRecords,
  mergeRecord,
  type GroupedRecordKind,
} from "#tools/records/store";
import { workKind } from "#tools/records/store/constants";

const options = {
  wordCap: 50,
  citations: citeAnything,
  disclosure: discloseAnything,
};

const duties = {
  ...workKind,
  name: "duties",
  namespace: "DT",
  purpose: "Duties owed.",
  location: { directory: ".ai/duties" },
  closing: { met: "the duty is done", void: "the duty no longer applies" },
  groupsApart: true,
} as const satisfies GroupedRecordKind;

async function createDuties() {
  const filesystem = createStagingFilesystem(createTemporaryProject({}).root);

  const ids: string[] = [];

  for (const group of ["taxes", "leases"]) {
    await createRecordGroup(
      filesystem,
      duties,
      group,
      "Duties.",
      discloseAnything,
    );

    ids.push(
      await addRecord(
        filesystem,
        [duties],
        duties,
        group,
        { title: "File it" },
        options,
      ),
    );
  }

  const [first = "", second = ""] = ids;

  return {
    filesystem,
    first,
    second,
  };
}

describe("a record kind naming closing events", () => {
  test("closes entries only on one of them, naming each with its meaning", async () => {
    const { filesystem, first, second } = await createDuties();

    for (const event of [undefined, "done"]) {
      await expect(
        closeRecords(filesystem, [duties], [first], event),
      ).rejects.toThrow(
        "`met`, the duty is done; `void`, the duty no longer applies",
      );
    }

    expect(await listRecords(filesystem, duties)).toHaveLength(2);

    await closeRecords(filesystem, [duties], [first], "met");

    expect(await listRecords(filesystem, duties)).toMatchObject([
      {
        entry: { id: second },
      },
    ]);
  });

  test("refuses an event for a kind naming none", async () => {
    const { filesystem } = await createDuties();

    const id = await addRecord(
      filesystem,
      [friction],
      friction,
      friction.name,
      {
        subject: "a",
        tried: "b",
        stopped: "c",
      },
      options,
    );

    await expect(
      closeRecords(filesystem, [friction], [id], "met"),
    ).rejects.toThrow("leave out --event");
  });
});

describe("a record kind keeping its groups apart", () => {
  test("merges no entry into one of another group", async () => {
    const { filesystem, first, second } = await createDuties();

    const merging = {
      note: undefined,
      noteCap: 20,
      optionsOf: () => Promise.resolve(options),
    };

    await expect(
      mergeRecord(
        filesystem,
        [duties],
        { removed: first, kept: second },
        merging,
      ),
    ).rejects.toThrow("only within one group");

    const twin = await addRecord(
      filesystem,
      [duties],
      duties,
      "leases",
      { title: "File it again" },
      options,
    );

    await mergeRecord(
      filesystem,
      [duties],
      { removed: twin, kept: second },
      merging,
    );

    expect(await listRecords(filesystem, duties)).toHaveLength(2);
  });
});
