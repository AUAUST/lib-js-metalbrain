import { resolve } from "node:path";

import { expect, test } from "vitest";

import { locateInstruction } from "#instructions";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";

const reference = "@auaust/unexported/rules/git.md";

async function locate(files: Record<string, string>) {
  const { root } = createTemporaryProject(files);

  return locateInstruction(
    {
      root,
      snippetsDir: "snippets",
      isOwned: () => Promise.resolve(true),
      findText: () => Promise.resolve(resolve(root, "definitions/git.md")),
    },
    reference,
    "AGENTS.md",
  );
}

test("a text the project's package ships without exporting it is the project's, a snippet overriding it", async () => {
  await expect(locate({})).resolves.toEqual({
    source: reference,
    contributor: undefined,
  });

  await expect(
    locate({ [`snippets/${reference}`]: "Commit.\n" }),
  ).resolves.toEqual({
    source: `snippets/${reference}`,
    contributor: undefined,
  });
});
