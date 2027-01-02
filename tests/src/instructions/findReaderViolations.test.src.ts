import { mkdirSync, symlinkSync } from "node:fs";

import { expect, test } from "vitest";

import { checkOwnProject } from "#tests/helpers/checkOwnProject.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { defineEntries } from "#tests/helpers/defineEntries.ts";

const owned = "shared/instructions";

const dependency = "node_modules/@fixtures/instructions";

async function check(reader: string, directory = owned, active = true) {
  const contributed = JSON.stringify({
    instructions: defineEntries([
      {
        kind: "skill",
        name: "guide",
      },
      {
        kind: "rule",
        name: "terms",
        readers: { [reader]: "always" },
      },
    ]),
  });

  const project = createTemporaryProject({
    ".config/metalbrain.mjs": `export default { preferred: ["claude"], extensions: ${active ? '["@fixtures/instructions"]' : "[]"} };`,
    [`${directory}/package.json`]: JSON.stringify({
      name: "@fixtures/instructions",
      type: "module",
      exports: {
        "./agents": "./agents.js",
        "./metalbrain/skills/*.md": "./metalbrain/skills/*.md",
        "./metalbrain/rules/*.md": "./metalbrain/rules/*.md",
      },
    }),
    [`${directory}/agents.js`]: `export default ${contributed};`,
    [`${directory}/metalbrain/skills/guide.md`]: "Guide.\n",
    [`${directory}/metalbrain/rules/terms.md`]: "Terms.\n",
  });

  if (directory === owned) {
    mkdirSync(project.resolve("node_modules/@fixtures"), { recursive: true });

    symlinkSync(project.resolve(directory), project.resolve(dependency));
  }

  await checkOwnProject(project.root, "readings");
}

test.each(["skills/absent", "agents/worker"])(
  "fails on a rule naming %s, which holds no readings of its own, as a reader",
  async (reader) => {
    await expect(check(reader)).rejects.toThrow(
      `rules/terms.md: ${reader}: a reader`,
    );
  },
);

test.each([
  ["a reader holding readings", "skills/guide", owned, true],
  ["an unknown one of a dependency", "skills/absent", dependency, true],
  ["one of an unlisted package", "skills/absent", owned, false],
] as const)("accepts %s", async (_, reader, directory, active) => {
  await expect(check(reader, directory, active)).resolves.toBeUndefined();
});
