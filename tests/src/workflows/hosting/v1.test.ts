import { existsSync, rmSync, writeFileSync } from "node:fs";
import { relative } from "node:path";

import { expect, test, vi } from "vitest";

import {
  checkProject,
  checkRecords,
  fillReference,
  findDisclosure,
  findRelatedRecords,
  getContributionSlots,
  installSetup,
  listAgents,
  listContributors,
  listFiles,
  listGeneratedRules,
  listMissingSetup,
  listReferenceFiles,
  loadLintPlugin,
  openProject,
  reportProject,
  syncProject,
} from "@auaust/metalbrain/hosting/v1";
import {
  collectExtensions,
  type ExtensionChoice,
  type ExtensionShape,
} from "@auaust/nexus/extensions";
import type { SiteContribution } from "@auaust/metalbrain/instructions";

import { workflowTimeout } from "#tests/constants.ts";
import { createHostFilesystem } from "#tests/doubles/createHostFilesystem.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { openHostedProject } from "#tests/helpers/openHostedProject.ts";

const reference = "@auaust/metalbrain/sections/shell.md";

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
  const { files } = await openHostedProject();

  const project = await openProject(relative(process.cwd(), files.root), {
    reporter: { warn: vi.fn(), info: vi.fn() },
    filesystem: createHostFilesystem(files.root),
  });

  expect(project?.root).toBe(files.root);
});

test("a project is synced, checked and reported over the host's own objects", async () => {
  const { project, files, reporter } = await openHostedProject(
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

test("a host receives what resolves a finding with it", async () => {
  const { project, reporter } = await openHostedProject({
    preferred: ["claude"],
    github: { repository: "acme/shop", planning: true },
  });

  await syncProject(project, { parts: ["generated-rules"] });

  expect(reporter.warn).toHaveBeenCalledExactlyOnceWith(
    expect.stringMatching(
      /No GitHub snapshot[^\n]*\n.*metalbrain github fetch/,
    ),
  );
});

test(
  "a tool sets a project up by installing what is listed until nothing is",
  { timeout: workflowTimeout },
  async () => {
    const {
      project,
      files,
    } = await openHostedProject({ preferred: ["claude"] });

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
  const { project, files } = await openHostedProject({ preferred: ["claude"] });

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
  const { project, files } = await openHostedProject({ preferred: ["claude"] });

  const before = files.read("AGENTS.md");

  await expect(installSetup(project, { part: "later" })).rejects.toThrow(
    'no setup part "later"',
  );

  await expect(installSetup(project, { part: "agents-file" })).rejects.toThrow(
    "cannot be installed now",
  );

  expect(files.read("AGENTS.md")).toBe(before);

  const { project: agentless } = await openHostedProject();

  expect(await listMissingSetup(agentless)).toEqual([]);
});

test("a failing check is answered by its name", async () => {
  const { project } = await openHostedProject(
    { preferred: ["claude"] },
    { ".ai/friction.yml": "nonsense: [" },
  );

  expect(await checkProject(project)).toContainEqual(
    expect.objectContaining({ check: "records" }),
  );
});

function writeBacklog(entry: string): string {
  return `purpose: Checks.\nentries:\n  - id: ${entry}\n    created: 2026-12-03T17:34:56Z\n`;
}

const citingBacklog = {
  ".ai/backlog/checks.yml": writeBacklog(
    "BL-000001\n    title: A flaw\n    sites:\n      - lib/cited.ts:2\n      - lib/held\n    related:\n      - BL-000002",
  ),
  ".ai/backlog/other.yml": writeBacklog("BL-000002\n    title: Another flaw"),
  "lib/cited.ts": "first\nsecond\n",
  "lib/held/inner.ts": "",
};

test("the records are checked alone, as the whole check does", async () => {
  const {
    project,
    files,
  } = await openHostedProject({ preferred: ["claude"] }, citingBacklog);

  expect(await checkRecords(project)).toEqual([]);

  rmSync(files.resolve(".ai/backlog/other.yml"));
  rmSync(files.resolve("lib/cited.ts"));

  const failures = await checkRecords(project);

  expect(failures).toEqual([{ check: "records", error: expect.any(Error) }]);

  const [failure] = failures;

  expect(String(failure?.error)).toContain("related to no entry BL-000002");
  expect(String(failure?.error)).toContain("`lib/cited.ts` names no file");

  const all = await checkProject(project);

  expect(all.filter(({ check }) => check === "records")).toEqual(failures);
});

test("the records check reports a backlog index a sync would regenerate", async () => {
  const index = ".ai/backlog/index.yml";

  const { project, files } = await openHostedProject(
    { preferred: ["claude"] },
    { ...citingBacklog, [index]: "checks: [" },
  );

  const departure = [
    {
      check: "records",
      error: expect.objectContaining({
        message: expect.stringContaining(`${index}: departs`),
      }),
    },
  ];

  expect(await checkRecords(project)).toEqual(departure);

  await syncProject(project);

  expect(await checkRecords(project)).toEqual([]);

  const category = files.read(".ai/backlog/other.yml");

  writeFileSync(
    files.resolve(".ai/backlog/other.yml"),
    category.replace("purpose: Checks.", "purpose: Others."),
  );

  expect(await checkRecords(project)).toEqual(departure);
});

test("an unknown part to sync is refused", async () => {
  const { project } = await openHostedProject({ preferred: ["claude"] });

  await expect(syncProject(project, { parts: ["later"] })).rejects.toThrow(
    'no part "later"',
  );
});

test("a sync leaves out the parts the host writes itself, those not known included", async () => {
  const { project, files } = await openHostedProject(
    { preferred: ["claude"] },
    { ".claude/settings.json": "{}\n" },
  );

  await syncProject(project, { except: ["references", "later"] });

  expect(files.read("AGENTS.md")).not.toContain("## Shell");
  expect(files.read(".claude/settings.json")).toContain("hook claude");
});

test.each([
  { state: "upgraded", rules: ["agent-records", "debt"] },
  { state: "new", rules: [] },
])(
  "$state, a project without code has no rule on debt markers, nor a text citing it",
  async ({ rules }) => {
    const { project, files } = await openHostedProject(
      { preferred: ["claude"], codeFiles: [] },
      Object.fromEntries(
        rules.map((rule) => {
          return [
            `.claude/rules/${rule}.md`,
            `<!-- @reference @auaust/metalbrain/rules/${rule}.md -->\n<!-- @end -->\n`,
          ];
        }),
      ),
    );

    for (const { part } of await listMissingSetup(project)) {
      await installSetup(project, { part });
    }

    await syncProject(project);

    expect(await checkProject(project)).toEqual([]);

    const records = files.read(".claude/rules/agent-records.md");

    expect(records).toContain("a backlog entry");
    expect(records).not.toContain("debt.md");
    expect(existsSync(files.resolve(".claude/rules/debt.md"))).toBe(false);
  },
);

test("a project preferring no agent has no agent files", async () => {
  const { project } = await openHostedProject();

  expect(await listReferenceFiles(project)).toEqual([]);
  expect(await listGeneratedRules(project)).toEqual([]);
  expect(await checkProject(project)).toEqual([]);
});

test("a reference is filled, or what keeps it from resolving told", async () => {
  const { project } = await openHostedProject({ preferred: ["claude"] });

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
  const { project } = await openHostedProject({
    preferred: ["claude"],
    github: { repository: "acme/lib", planning: true },
  });

  expect(await listGeneratedRules(project)).toEqual([
    ".claude/rules/planning-sheet.md",
    ".claude/rules/planning-sheet/**/*.md",
  ]);
});

test("what a package too new to read installed is left as written", async () => {
  const guide = "<!-- @reference acme/guide.md -->\nInstalled.\n<!-- @end -->\n";

  const { project, files, reporter } = await openHostedProject(
    {
      preferred: ["claude"],
      extensions: ["acme"],
    },
    {
      "node_modules/acme/package.json": JSON.stringify({
        name: "acme",
        version: "9.0.0",
        type: "module",
        exports: {
          "./agents": "./agents.js",
          "./agents/rules": "./rules.js",
          "./*.md": "./*.md",
        },
      }),
      "node_modules/acme/agents.js": `export default ${JSON.stringify({
        instructions: {
          version: "9.0",
          entries: [{ kind: "rule", name: "guide" }],
        },
      })};`,
      "node_modules/acme/rules.js": `export default { version: "9.0", entries: [{ name: "acme-map" }] };`,
      "node_modules/acme/guide.md": "Newer.\n",
      ".claude/rules/guide.md": guide,
      ".claude/rules/acme-map.md": "Installed map.\n",
    },
  );

  expect(
    await fillReference(project, {
      args: ["acme/guide.md"],
      file: ".claude/rules/guide.md",
    }),
  ).toEqual({ unresolved: expect.stringContaining("acme") });

  expect(await listGeneratedRules(project)).toContain(
    ".claude/rules/acme-map.md",
  );

  await syncProject(project);

  expect(files.read(".claude/rules/guide.md")).toBe(guide);
  expect(files.read(".claude/rules/acme-map.md")).toBe("Installed map.\n");

  await reportProject(project);

  expect(reporter.warn).toHaveBeenCalledWith(
    expect.stringContaining("@auaust/metalbrain"),
  );
});

test("a commit finds its records by its subject and the debt it adds", async () => {
  const { project } = await openHostedProject(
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
  const { project } = await openHostedProject({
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

test("the files of the logs a project declares are listed once it is given", async () => {
  const { project } = await openHostedProject({
    logs: [
      {
        kind: "observation",
        name: "finding",
        prefix: "FD",
        purpose: "Seen.",
      },
      {
        kind: "work",
        name: "claim",
        prefix: "CL",
        purpose: "Owed.",
      },
    ],
  });

  const own = await listFiles();

  const declared = await listFiles(project);

  expect(declared).toEqual(
    own.map((file) => {
      return file.name === "records"
        ? {
            ...file,
            globs: [...file.globs, ".ai/finding.yml", ".ai/claim/*.yml"],
          }
        : file;
    }),
  );
});

test("what needs no project is given as plain data", async () => {
  expect(await listAgents()).toContainEqual(
    expect.objectContaining({ name: "claude", shellVariable: "CLAUDECODE" }),
  );

  const files = await listFiles();

  const local = files.filter(({ local }) => local);

  expect(local.flatMap(({ globs }) => globs)).toEqual([
    ".ai/issues/",
    ".ai/handoffs/",
    ".ai/reports/",
  ]);

  expect(
    files
      .filter(({ recordsCheckOnly }) => recordsCheckOnly)
      .map(({ name }) => name),
  ).toEqual(["records", "scratchpad"]);

  const slots = await getContributionSlots();

  expect(slots["agents.instructions"]).toMatchObject({
    version: "2.3",
    package: { name: "@auaust/metalbrain" },
  });

  expect(slots["agents.sites"]).toMatchObject({
    version: "1.0",
    package: { name: "@auaust/metalbrain" },
  });

  expect((await loadLintPlugin()).rules).toBeTypeOf("object");
});

test("a host's own choices decline a contributor of metalbrain's, or one of its entries", async () => {
  const contributors = await listContributors();

  const opened = await getContributionSlots();

  function listSites(choice: ExtensionChoice) {
    const registry = collectExtensions<ExtensionShape>(
      [
        {
          name: "host",
          owns: { slots: opened },
        },
        ...contributors.map(({ contributes, ...contributor }) => {
          return {
            ...contributor,
            contributes: Object.fromEntries(
              Object.entries(contributes).filter(([slot]) => slot in opened),
            ),
          };
        }),
      ],
      {
        choices: new Map([
          ["@auaust/metalbrain/github", { statement: "extensions", choice }],
        ]),
        isActive: () => true,
      },
    );

    return registry
      .registered("agents.sites" as never)
      .map(({ entry }) => (entry as SiteContribution).name);
  }

  expect(contributors.map(({ name }) => name)).toEqual([
    "@auaust/metalbrain/records",
    "@auaust/metalbrain/git",
    "@auaust/metalbrain/planning",
    "@auaust/metalbrain/github",
  ]);

  expect(listSites({})).toEqual(["github"]);
  expect(listSites(false)).toEqual([]);

  expect(
    listSites({
      "agents.sites": { github: false },
    }),
  ).toEqual([]);

  expect(() => {
    return listSites({
      "agents.sites": { gitlab: false },
    });
  }).toThrow("gitlab");
});
