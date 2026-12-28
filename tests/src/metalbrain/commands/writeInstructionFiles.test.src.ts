import { expect, test } from "vitest";

import { writeInstructionFiles } from "#metalbrain/commands";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { linkPackage } from "#tests/helpers/linkPackage.ts";
import { loadOwnSource } from "#tests/helpers/loadOwnSource.ts";

const agentsFile = "<!-- @debt a rule to split -->\n\n<!-- @reference @auaust/metalbrain/sections/shell.md -->\n<!-- @end -->\n";

test("fills references beside a debt marker and updates the backlog's index", async () => {
  const project = createTemporaryProject({
    ".config/metalbrain.mjs": 'export default { preferred: ["claude"], github: { repository: "acme/consumer" } };',
    "AGENTS.md": agentsFile,
    ".ai/backlog/tools.yml": "purpose: Tools.\nentries: []\n",
    ".ai/backlog/index.yml": "stale:\n  purpose: Stale.\n  entries: []\n",
  });

  linkPackage(
    "@auaust/metalbrain",
    project.resolve("node_modules/@auaust/metalbrain"),
  );

  const { filesystem, ...source } = await loadOwnSource(project.root);

  await writeInstructionFiles({ ...source, filesystem }, [
    "instructions",
    "references",
  ]);

  const agents = await filesystem.read("AGENTS.md");

  expect(agents).toContain("<!-- @debt a rule to split -->");
  expect(agents).toContain("Shell");

  const index = await filesystem.read(".ai/backlog/index.yml");

  expect(index).toContain("Tools.");
  expect(index).not.toContain("Stale.");
});
