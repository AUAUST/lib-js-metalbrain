import { globSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vitest";

import { countWords, listTableCells } from "#foundation/markdown";
import {
  collectContributors,
  isInstruction,
  type InstructionContribution,
} from "#instructions";
import {
  getBuiltInOrigin,
  listBuiltInDocuments,
  listBuiltInInstructions,
} from "#instructions/builtins";
import { tableCellWords } from "#instructions/constants";
import { listDefinedTexts, listOverruns } from "#instructions/form";
import { getTextFile } from "#instructions/operations/getTextFile.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { createOwnContributors } from "#workflows/commands/operations/createOwnContributors.ts";
import { readTextPackage } from "#workflows/commands/operations/readTextPackage.ts";

const root = fileURLToPath(new URL("../../../", import.meta.url));

function listDefinitionTexts() {
  return globSync("src/**/definitions/**/*.md", { cwd: root });
}

const hostName = /engrenage|batiment|auaust(?!\/metalbrain\/)/iu;

async function readTexts() {
  const files = [
    ...globSync("data/metalbrain/templates/*.md", { cwd: root }),
    ...listDefinitionTexts(),
  ];

  expect(files).not.toHaveLength(0);

  return Promise.all(
    files.map(async (file) => {
      return { file, text: await readFile(join(root, file), "utf-8") };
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

  const overruns = [...listBuiltInInstructions(), ...contributed].flatMap(
    (entry) => {
      return isInstruction(entry) ? listOverruns(entry) : [];
    },
  );

  expect(overruns).toEqual([]);
});

test("every text beside a definition is one its contributor's definitions use", async () => {
  const textPackage = await readTextPackage();

  const contributed = createOwnContributors(textPackage, {
    planning: true,
  }).flatMap(({ texts, contributes }) => {
    const contribution = contributes?.["agents.instructions"];

    if (texts === undefined || contribution === undefined) {
      return [];
    }

    const entries = "entries" in contribution
      ? contribution.entries
      : contribution;

    return { texts, entries: entries as readonly InstructionContribution[] };
  });

  const builtIn = {
    texts: getBuiltInOrigin(textPackage.root),
    entries: [...listBuiltInInstructions(), ...listBuiltInDocuments()],
  };

  const used = await Promise.all(
    [builtIn, ...contributed].flatMap(({ texts, entries }) => {
      return entries
        .flatMap((entry) => {
          if (entry.kind === "fact") {
            return [];
          }

          return listDefinedTexts(
            entry.kind === "document" ? entry : entry.body,
          );
        })
        .map((text) => getTextFile([texts], text, textPackage.name));
    }),
  );

  expect(listDefinitionTexts().toSorted()).toEqual(
    [...new Set(used)].map((file) => relative(root, file)).toSorted(),
  );
});
