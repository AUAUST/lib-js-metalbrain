import { describe, expect, test } from "vitest";

import { mockCwd } from "#tests/doubles/mockCwd.ts";
import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { bindMetalbrain } from "#tests/helpers/bindMetalbrain.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { runDefinition } from "#tests/helpers/runDefinition.ts";

const metalbrain = bindMetalbrain();

function createProject(files: Readonly<Record<string, string>> = {}) {
  const project = createTemporaryProject({
    "package.json": JSON.stringify({ type: "module", name: "project" }),
    ".config/metalbrain.mjs": 'export default { preferred: ["claude"] };',
    "src/index.ts": "",
    ".ai/backlog/tools.yml": "purpose: Tools.\nentries:\n  - id: BL-3fa9c1\n    title: A claim\n",
    ".ai/backlog/index.yml": "tools:\n  purpose: Tools.\n  entries: [BL-3fa9c1]\n",
    ".ai/friction.yml": "entries:\n  - id: FR-08d2e7\n    subject: git add\n    tried: ran it\n    stopped: reran\n",
    ...files,
  });

  mockCwd(project.root);

  return project;
}

describe("metalbrain show", { timeout: binaryTimeout }, () => {
  test("prints entries of several kinds, each under its kind", async () => {
    createProject();

    const {
      messages,
    } = await runDefinition(metalbrain, "show", "BL-3fa9c1", "FR-08d2e7");

    expect(messages.map(({ text }) => text)).toEqual([
      "backlog:",
      "└ tools:",
      "  BL-3fa9c1 A claim",
      "friction:",
      "└ FR-08d2e7 git add",
      "  tried: ran it",
      "  stopped: reran",
    ]);
  });

  test.each([
    ["read", "FR-08d2e7"],
    ["friction", "read", "FR-08d2e7"],
    ["backlog", "read", "BL-3fa9c1"],
  ])("reads an entry as %s %s", async (...args) => {
    createProject();

    const { messages } = await runDefinition(metalbrain, ...args);

    expect(messages.map(({ text }) => text)).toContain(
      args.includes("backlog") ? "  BL-3fa9c1 A claim" : "└ FR-08d2e7 git add",
    );
  });

  test.each([
    ["friction", "edit", "FR-08d2e7", "--subject", "renamed"],
    ["backlog", "edit", "BL-3fa9c1", "--title", "renamed"],
  ])("changes an entry as %s %s", async (...args) => {
    const project = createProject({
      ".ai/backlog/tools.yml": "purpose: Tools.\nentries:\n  - id: BL-3fa9c1\n    created: 2026-07-01T10:00:00Z\n    title: A claim\n",
      ".ai/friction.yml": "entries:\n  - id: FR-08d2e7\n    created: 2026-07-01T10:00:00Z\n    subject: git add\n    tried: ran it\n    stopped: reran\n",
    });

    await runDefinition(metalbrain, ...args);

    expect(
      project.read(
        args.includes("backlog") ? ".ai/backlog/tools.yml" : ".ai/friction.yml",
      ),
    ).toContain("renamed");
  });

  test("splits comma-separated IDs, keeping their order", async () => {
    createProject();

    const {
      messages,
    } = await runDefinition(metalbrain, "show", "FR-08d2e7,", " BL-3fa9c1");

    expect(messages.map(({ text }) => text)).toEqual([
      "friction:",
      "└ FR-08d2e7 git add",
      "  tried: ran it",
      "  stopped: reran",
      "backlog:",
      "└ tools:",
      "  BL-3fa9c1 A claim",
    ]);
  });

  test("prints the entries found and lists the IDs naming no open entry, without failing", async () => {
    createProject();

    const {
      messages,
    } = await runDefinition(metalbrain, "show", "FR-ffffff", "FR-08d2e7");

    expect(messages.map(({ text }) => text)).toEqual([
      "friction:",
      "└ FR-08d2e7 git add",
      "  tried: ran it",
      "  stopped: reran",
      "Not printed:\n- No open friction entry FR-ffffff: closed, or never recorded here; find open entries with `pnpm metalbrain friction search <keyword>`",
    ]);

    expect(process.exitCode).toBeUndefined();
  });
});
