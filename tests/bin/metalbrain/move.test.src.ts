import { describe, expect, test } from "vitest";

import { mockCwd } from "#tests/doubles/mockCwd.ts";
import { bindMetalbrain } from "#tests/helpers/bindMetalbrain.ts";
import { checkOwnProject } from "#tests/helpers/checkOwnProject.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { runDefinition } from "#tests/helpers/runDefinition.ts";

const moved = "BL-0a0a0a";

const related = "BL-0b0b0b";

const waiting = "BL-0c0c0c";

const noted = "FR-0d0d0d";

const claims = {
  kind: "work",
  name: "claim",
  prefix: "CL",
  purpose: "What others claim.",
  closing: { settled: "both sides agreed" },
};

const created = "created: 2026-11-20T00:00:00Z";

const files = {
  ".ai/backlog/tools.yml": `purpose: Tools.
taps:
  - { id: ${moved}, at: 2026-11-21T00:00:00Z, note: seen again }
entries:
  - id: ${moved}
    title: Late refund
    related: [${related}]
    ${created}
  - id: ${related}
    title: Missing invoice
    ${created}
  - id: ${waiting}
    title: Refund policy
    wait:
      on: ${moved}
      why: it settles the amount
    ${created}
`,
  ".ai/backlog/index.yml": `tools:
  purpose: Tools.
  entries: [${moved}, ${related}, ${waiting}]
`,
  ".ai/claim/asked.yml": "purpose: Claims asked.\nentries:\n  - id: CL-0e0e0e\n    title: Deposit\n    created: 2026-11-20T00:00:00Z\n",
  ".ai/claim/index.yml": "asked:\n  purpose: Claims asked.\n  entries: [CL-0e0e0e]\n",
  ".ai/friction.yml": `entries:
  - id: ${noted}
    subject: A slow tool
    tried: once
    stopped: twice
    ${created}
`,
};

function createProject(others = {}) {
  const project = createTemporaryProject({
    "package.json": JSON.stringify({ type: "module", name: "project" }),
    ".config/metalbrain.mjs": `export default ${JSON.stringify({ preferred: ["claude"], logs: [claims] })};`,
    ...files,
    ...others,
  });

  mockCwd(project.root);

  return project;
}

async function run(...args: string[]) {
  const { entries } = await runDefinition(bindMetalbrain(), ...args);

  return JSON.stringify(entries);
}

async function createMoved() {
  const project = createProject();

  await run("move", moved, "--to", "claim", "--category", "asked");

  return project;
}

describe("an entry moved to another log", () => {
  test("keeps its ID, creation date and taps, and passes the records' check", async () => {
    const project = await createMoved();

    const file = project.read(".ai/claim/asked.yml");

    expect(file).toContain(`id: ${moved}`);
    expect(file).toContain(created);
    expect(file).toContain("seen again");

    expect(project.read(".ai/claim/index.yml")).toContain(moved);

    expect(project.read(".ai/backlog/tools.yml")).not.toContain(`id: ${moved}`);
    expect(project.read(".ai/backlog/index.yml")).not.toContain(moved);

    await expect(
      checkOwnProject(project.root, "records"),
    ).resolves.toBeUndefined();
  });

  test("is found by every command taking its ID", async () => {
    const project = await createMoved();

    await expect(run("show", moved)).resolves.toContain("Late refund");

    await expect(run("backlog", "show", moved)).resolves.toContain(
      "Late refund",
    );

    await run("backlog", "update", moved, "--why", "asked twice");

    await run("backlog", "tap", moved, "--note", "a third time");

    await run("backlog", "wait", moved, "--on", "user", "--questions", "Who?");

    await run("backlog", "unwait", moved);

    const file = project.read(".ai/claim/asked.yml");

    expect(file).toContain("asked twice");
    expect(file).toContain("a third time");
  });

  test("shows in its log's list the relations entries of other logs name", async () => {
    createProject();

    await run("backlog", "relate", related, noted);

    await expect(run("friction", "list")).resolves.toContain(related);
  });

  test("keeps the relations and waits naming it, until it closes", async () => {
    const project = await createMoved();

    await expect(run("backlog", "show", related)).resolves.toContain(moved);

    await expect(run("backlog", "list", "--full")).resolves.toContain(moved);

    await expect(run("backlog", "list", "--due")).resolves.not.toContain(
      waiting,
    );

    await run("backlog", "unrelate", related, moved);

    await run("backlog", "relate", related, moved);

    await expect(run("close", moved)).rejects.toThrow(
      "`pnpm metalbrain claim close` --event",
    );

    await expect(run("close", moved, "--event", "settled")).resolves.toContain(
      waiting,
    );

    const backlog = project.read(".ai/backlog/tools.yml");

    expect(backlog).not.toContain("related");
    expect(backlog).toContain(`on: ${moved}`);

    await expect(run("backlog", "list", "--due")).resolves.toContain(waiting);
  });

  test("hands its links over to the entry it merges into", async () => {
    const project = await createMoved();

    await expect(run("backlog", "merge", moved, related)).rejects.toThrow(
      "only within one log",
    );

    await run("claim", "merge", moved, "CL-0e0e0e");

    expect(project.read(".ai/backlog/tools.yml")).toContain("on: CL-0e0e0e");
    expect(project.read(".ai/claim/asked.yml")).toContain(related);
  });
});

describe("a move", () => {
  test("refuses a log lacking what the entry holds, naming it, and moves none", async () => {
    const project = createProject();

    await expect(
      run("move", related, moved, "--to", "friction"),
    ).rejects.toThrow("`title`");

    await expect(
      run("move", related, noted, "--to", "claim", "--category", "asked"),
    ).rejects.toThrow("`subject`, `tried`, `stopped`");

    await expect(run("move", moved, "--to", "claim")).rejects.toThrow(
      "pnpm metalbrain claim categories",
    );

    expect(project.read(".ai/backlog/tools.yml")).toBe(
      files[".ai/backlog/tools.yml"],
    );
  });
});

describe("an update through another log", () => {
  test("refuses a field the entry's log lacks", async () => {
    createProject();

    await expect(
      run("backlog", "update", noted, "--why", "text"),
    ).rejects.toThrow("holds no `why`");
  });
});

describe("the records' check", () => {
  test("refuses one ID held in two logs", async () => {
    const project = createProject({
      ".ai/claim/asked.yml": `purpose: Claims asked.\nentries:\n  - id: ${moved}\n    title: Deposit\n    ${created}\n`,
      ".ai/claim/index.yml": `asked:\n  purpose: Claims asked.\n  entries: [${moved}]\n`,
    });

    await expect(checkOwnProject(project.root, "records")).rejects.toThrow(
      "ID already held by an entry of .ai/backlog/tools.yml",
    );
  });
});
