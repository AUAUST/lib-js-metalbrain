import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vitest";

import { countWords, listTableCells } from "#foundation/markdown";
import { collectContributors, isInstruction } from "#instructions";
import { builtInInstructions } from "#instructions/builtins";
import { tableCellWords } from "#instructions/constants";
import { listOverruns } from "#instructions/form";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { createOwnContributors } from "#workflows/commands/operations/createOwnContributors.ts";
import { readTextPackage } from "#workflows/commands/operations/readTextPackage.ts";

const directory = fileURLToPath(
  new URL("../../../data/metalbrain", import.meta.url),
);

const hostName = /engrenage|batiment|auaust(?!\/metalbrain\/)/iu;

async function readTexts() {
  const shipped = await readdir(directory, { recursive: true });

  const files = shipped.filter((file) => file.endsWith(".md"));

  expect(files).not.toHaveLength(0);

  return Promise.all(
    files.map(async (file) => {
      return { file, text: await readFile(join(directory, file), "utf-8") };
    }),
  );
}

test("no shipped text names a command or package of a host", async () => {
  const texts = await readTexts();

  const naming = texts.flatMap(({ file, text }) => {
    return text
      .split("\n")
      .filter((line) => hostName.test(line))
      .map((line) => `${file}: ${line}`);
  });

  expect(naming).toEqual([]);
});

test("no table cell of a shipped text exceeds the table cell limit", async () => {
  const texts = await readTexts();

  const violations = texts.flatMap(({ file, text }) => {
    return listTableCells(text)
      .filter((cell) => countWords(cell.text) > tableCellWords)
      .map(({ line }) => `${file}:${line}`);
  });

  expect(violations).toEqual([]);
});

test("no title or description metalbrain states exceeds its cap", async () => {
  const { root } = createTemporaryProject();

  const registry = await collectContributors(
    createOwnContributors(await readTextPackage(), { planning: true }),
    {
      root,
      source: "the test",
      listed: [],
      locateExport: undefined,
    },
  );

  const contributed = registry
    .registered("agents.instructions")
    .map(({ entry }) => entry);

  expect(contributed).not.toHaveLength(0);

  const overruns = [...builtInInstructions, ...contributed].flatMap((entry) => {
    return isInstruction(entry) && !("former" in entry)
      ? listOverruns(entry)
      : [];
  });

  expect(overruns).toEqual([]);
});
