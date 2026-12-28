import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";

import { expect, test, vi } from "vitest";

import {
  checkProject,
  fillReference,
  findDisclosure,
  findRelatedRecords,
  getContributionSlots,
  installSetup,
  listAgents,
  listFiles,
  listGeneratedRules,
  listMissingSetup,
  listReferenceFiles,
  loadLintPlugin,
  openProject,
  reportProject,
  syncProject,
  type HostFilesystem,
} from "@auaust/metalbrain/hosting/v1";

import { workflowTimeout } from "#tests/constants.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { linkPackage } from "#tests/helpers/linkPackage.ts";

const reference = "@auaust/metalbrain/sections/shell.md";

/**
 * A host's files on disk, offering only what the entry declares it calls.
 */
function createHostFilesystem(root: string): HostFilesystem {
  const {
    globSync,
    existsSync,
    statSync,
  } = process.getBuiltinModule("node:fs");

  function glob(patterns: string | readonly string[]) {
    return globSync(patterns, { cwd: root }).toSorted();
  }

  return {
    async read(file) {
      return existsSync(join(root, file))
        ? readFileSync(join(root, file), "utf-8")
        : undefined;
    },
    async exists(file) {
      return existsSync(join(root, file));
    },
    async isDirectory(directory) {
      return (
        statSync(join(root, directory), {
          throwIfNoEntry: false,
        })?.isDirectory() === true
      );
    },
    async glob(patterns) {
      return glob(patterns);
    },
    async list(directory) {
      return glob(`${directory}/**/*.*`);
    },
    async write(file, content) {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      writeFileSync(join(root, file), content);
    },
    async remove(file) {
      rmSync(join(root, file), { force: true });
    },
    changes: () => [],
  };
}

async function open(
  {
    preferred,
    ...stated
  }: { readonly preferred?: readonly string[]; readonly github?: object } = {},
  files: Readonly<Record<string, string>> = {},
) {
  const project = createTemporaryProject({
    ".git/HEAD": "",
    "package.json": '{"type":"module"}',
    ".config/metalbrain.mjs": `export default ${JSON.stringify(stated)};`,
    "AGENTS.md": `<!-- @reference ${reference} -->\n<!-- @end -->\n`,
    ".claude/rules/plain.md": "Plain.\n",
    ...files,
  });

  linkPackage(
    "@auaust/metalbrain",
    project.resolve("node_modules/@auaust/metalbrain"),
  );

  const reporter = { warn: vi.fn(), info: vi.fn() };

  const opened = await openProject(project.root, {
    reporter,
    filesystem: createHostFilesystem(project.root),
    preferred,
  });

  if (opened === undefined) {
    throw new Error("The project holds no configuration");
  }

  return {
    files: project,
    project: opened,
    reporter,
  };
}

test("a project without configuration opens as nothing", async () => {
  const { root } = createTemporaryProject({ "package.json": "{}" });

  expect(
    await openProject(root, {
      reporter: { warn: vi.fn(), info: vi.fn() },
      filesystem: createHostFilesystem(root),
    }),
  ).toBeUndefined();
});

test("a project opens at a relative root as at its absolute one", async () => {
  const { files } = await open();

  const project = await openProject(relative(process.cwd(), files.root), {
    reporter: { warn: vi.fn(), info: vi.fn() },
    filesystem: createHostFilesystem(files.root),
  });

  expect(project?.root).toBe(files.root);
});

test("a project is synced, checked and reported over the host's own objects", async () => {
  const { project, files, reporter } = await open(
    { preferred: ["claude"] },
    { ".claude/settings.json": "{}\n" },
  );

  expect(await listReferenceFiles(project)).toEqual(["AGENTS.md"]);

  await syncProject(project, {
    parts: ["instructions", "references", "settings"],
  });

  expect(files.read("AGENTS.md")).toContain("## Shell");
  expect(files.read(".claude/settings.json")).toContain("hook claude");
  expect(await checkProject(project)).toEqual([]);

  await reportProject(project, { reports: ["missing-compass"] });

  expect(reporter.info).toHaveBeenCalledExactlyOnceWith(
    expect.stringContaining("no Compass"),
  );
});

test(
  "a tool sets a project up by installing what is listed until nothing is",
  { timeout: workflowTimeout },
  async () => {
    const { project, files } = await open({ preferred: ["claude"] });

    rmSync(files.resolve("AGENTS.md"));

    const installed: string[] = [];

    for (
      let [next] = await listMissingSetup(project);
      next !== undefined;
      [next] = await listMissingSetup(project)
    ) {
      expect(installed).not.toContain(next.part);

      await installSetup(project, { part: next.part });

      installed.push(next.part);
    }

    expect(installed).toEqual([
      "agents-file",
      "rules",
      "backlog",
      "claude-settings",
    ]);

    expect(files.read("AGENTS.md")).toContain("sections/backlog.md");
    expect(files.read(".claude/rules/git.md")).toContain("@reference");
    expect(files.read(".claude/rules/backlog.md")).toContain("@reference");

    expect(files.read(".claude/skills/curation/SKILL.md")).toContain(
      "@reference",
    );

    expect(files.read(".claude/agents/analyser.md")).toContain("@reference");
    expect(files.read(".ai/backlog/index.yml")).toContain("Generated");
    expect(files.read(".ai/scratchpad.md")).toContain("# Scratchpad");
    expect(files.read(".claude/settings.json")).toContain("hook claude");

    await syncProject(project);

    expect(await checkProject(project)).toEqual([]);
    expect(await listMissingSetup(project)).toEqual([]);
  },
);

test("only the chosen rules are installed, among those offered", async () => {
  const { project, files } = await open({ preferred: ["claude"] });

  const listed = await listMissingSetup(project);

  const rules = listed.find(({ part }) => part === "rules");

  expect(rules?.choices).toContainEqual({ name: "git", isDefault: true });

  expect(rules?.choices).not.toContainEqual(
    expect.objectContaining({ name: "backlog" }),
  );

  await installSetup(project, { part: "rules", choices: ["debt"] });

  expect(files.read(".claude/rules/debt.md")).toContain("@reference");

  const after = await listMissingSetup(project);

  expect(after.find(({ part }) => part === "rules")?.choices).toContainEqual({
    name: "git",
    isDefault: true,
  });

  await expect(
    installSetup(project, { part: "rules", choices: ["backlog"] }),
  ).rejects.toThrow('no choice "backlog"');
});

test("setup refuses a part it does not know or list, and lists none without an agent", async () => {
  const { project, files } = await open({ preferred: ["claude"] });

  const before = files.read("AGENTS.md");

  await expect(installSetup(project, { part: "later" })).rejects.toThrow(
    'no setup part "later"',
  );

  await expect(installSetup(project, { part: "agents-file" })).rejects.toThrow(
    "cannot be installed now",
  );

  expect(files.read("AGENTS.md")).toBe(before);

  const { project: agentless } = await open();

  expect(await listMissingSetup(agentless)).toEqual([]);
});

test("a failing check is answered by its name", async () => {
  const { project } = await open(
    { preferred: ["claude"] },
    { ".ai/friction.yml": "nonsense: [" },
  );

  expect(await checkProject(project)).toContainEqual(
    expect.objectContaining({ check: "records" }),
  );
});

test("an unknown part to sync is refused", async () => {
  const { project } = await open({ preferred: ["claude"] });

  await expect(syncProject(project, { parts: ["later"] })).rejects.toThrow(
    'no part "later"',
  );
});

test("a sync leaves out the parts the host writes itself, those not known included", async () => {
  const { project, files } = await open(
    { preferred: ["claude"] },
    { ".claude/settings.json": "{}\n" },
  );

  await syncProject(project, { except: ["references", "later"] });

  expect(files.read("AGENTS.md")).not.toContain("## Shell");
  expect(files.read(".claude/settings.json")).toContain("hook claude");
});

test("a project preferring no agent has no agent files", async () => {
  const { project } = await open();

  expect(await listReferenceFiles(project)).toEqual([]);
  expect(await listGeneratedRules(project)).toEqual([]);
  expect(await checkProject(project)).toEqual([]);
});

test("a reference is filled, or what keeps it from resolving told", async () => {
  const { project } = await open({ preferred: ["claude"] });

  expect(
    await fillReference(project, { args: [reference], file: "AGENTS.md" }),
  ).toEqual({ body: expect.stringContaining("## Shell") });

  expect(
    await fillReference(project, {
      args: ["@auaust/metalbrain/sections/absent.md"],
      file: "AGENTS.md",
    }),
  ).toEqual({ unresolved: expect.any(String) });
});

test("the rules planning generates are listed before they are written", async () => {
  const { project } = await open({
    preferred: ["claude"],
    github: { repository: "acme/lib", planning: true },
  });

  expect(await listGeneratedRules(project)).toEqual([
    ".claude/rules/planning-sheet.md",
    ".claude/rules/planning-sheet/**/*.md",
  ]);
});

test("a commit finds its records by its subject and the debt it adds", async () => {
  const { project } = await open(
    {},
    {
      ".ai/backlog/tooling.yml": `purpose: Tools.
entries:
  - id: BL-aaaaaa
    title: Quokka enclosure leaks water
    created: 2026-01-01T00:00:00Z
  - id: BL-bbbbbb
    title: Printer jams on glossy paper
    created: 2026-01-01T00:00:00Z
`,
    },
  );

  async function find(subject: string, added: readonly string[] = []) {
    return (
      await findRelatedRecords(project, {
        subject,
        files: [],
        added,
      })
    ).join("\n");
  }

  expect(await find("quokka enclosure leaks water")).toContain("BL-aaaaaa");
  expect(await find("unrelated")).toBe("");

  expect(
    await find("unrelated", ["  // @debt quokka enclosure leaks water"]),
  ).toContain("BL-aaaaaa");
});

test("a text naming a private repository is refused", async () => {
  const { project } = await open({
    github: {
      repository: "acme/lib",
      repositories: {
        lib: { repository: "acme/lib", visibility: "public" },
        app: { repository: "acme/app", visibility: "private" },
      },
    },
  });

  expect(
    await findDisclosure(project, {
      subject: "The text",
      text: "See acme/app",
    }),
  ).toContain("The text references `acme/app`");

  expect(
    await findDisclosure(project, {
      subject: "The text",
      text: "See acme/lib",
    }),
  ).toBeUndefined();
});

test("what needs no project is given as plain data", async () => {
  expect(await listAgents()).toEqual([
    { name: "claude", shellVariable: "CLAUDECODE" },
  ]);

  const files = await listFiles();

  const local = files.filter(({ local }) => local);

  expect(local.flatMap(({ globs }) => globs)).toEqual([
    ".ai/issues/",
    ".ai/handoffs/",
    ".ai/reports/",
  ]);

  const slots = await getContributionSlots();

  expect(Object.keys(slots)).toEqual(["agents.instructions"]);

  expect(slots["agents.instructions"]).toMatchObject({
    version: "2.0",
    package: { name: "@auaust/metalbrain" },
  });

  expect((await loadLintPlugin()).rules).toBeTypeOf("object");
});
