import { expect, test } from "vitest";

import { getRuleTemplates } from "#instructions/operations/getRuleTemplates.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { defineEntries } from "#tests/helpers/defineEntries.ts";
import { loadOwnSource } from "#tests/helpers/loadOwnSource.ts";
import { renderInstructionPackage } from "#tests/helpers/renderInstructionPackage.ts";
import {
  loadFragmentRenderer,
  loadInstructionRegistry,
} from "#workflows/commands";

test("writes the paths a package registers its rule with to the rule file's frontmatter", async () => {
  const project = createTemporaryProject({
    ".config/metalbrain.mjs": 'export default { extensions: ["@fixtures/rules"] };',
    ...renderInstructionPackage(
      "@fixtures/rules",
      {
        instructions: defineEntries([
          {
            kind: "rule",
            name: "pathed",
            paths: ["fixture/**"],
          },
        ]),
      },
      {
        "rules/pathed.md": "Pathed.\n",
      },
    ),
  });

  const source = await loadOwnSource(project.root);

  const templates = await getRuleTemplates({
    renderer: await loadFragmentRenderer(source),
    instructions: await loadInstructionRegistry(source),
  });

  expect(templates.find(({ name }) => name === "pathed")?.content).toMatch(
    /^---\npaths:\n {2}- fixture\/\*\*\n---\n/u,
  );
});
