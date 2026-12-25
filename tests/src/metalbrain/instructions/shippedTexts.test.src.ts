import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vitest";

import { countWords, listTableCells } from "#foundation/markdown";
import { tableCellWords } from "#metalbrain/instructions/constants";

const directory = fileURLToPath(
  new URL("../../../../data/metalbrain", import.meta.url),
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
