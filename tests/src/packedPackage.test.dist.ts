import { execFile } from "node:child_process";
import { mkdirSync, symlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { build } from "tsdown";
import { expect, test } from "vitest";

import { keys } from "@auaust/toolkit/object";

import { workflowTimeout } from "#tests/constants.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";

import manifest from "#package.json" with { type: "json" };

const run = promisify(execFile);

const packageRoot = fileURLToPath(new URL("../../", import.meta.url));

const modules = keys(manifest.exports).filter((path) => {
  return !path.includes("*") && !path.endsWith(".json");
});

/**
 * What engrenage takes from the package, by the path exporting it.
 */
const engrenageNames = {
  "backlog/constants": [],
  "commands": [
    "checkAgentFiles",
    "createReferenceContext",
    "isProjectFile",
    "loadHostedSource",
    "loadInstructionInputs",
    "writeAgentFiles",
  ],
  "commands/constants": ["ownAgents"],
  "debt/constants": [],
  "instructions": [
    "addAgentRules",
    "formatReferenceMarker",
    "formatTextReference",
    "getMissingRuleTemplates",
    "installAgentsFile",
    "listReferenceFiles",
    "listReferences",
    "readInstructionPath",
  ],
  "instructions/constants": [],
  "kinds": ["formatRecordTree"],
  "kinds/constants": [],
  "lint": ["metalbrainPlugin"],
  "planning": ["issueDraftsDirectory", "locateGithubSnapshot"],
  "records": ["findSimilarRecords", "writeRecordIndex"],
  "runtimes": [
    "addAgentSkills",
    "createReferenceFiller",
    "getInstructionTemplates",
    "hasPreferredAgents",
  ],
};

function checkTypes(cwd: string) {
  return run(
    process.execPath,
    [join(cwd, "node_modules/typescript/bin/tsc"), "--project", cwd],
    { cwd },
  );
}

async function installPacked(files: Readonly<Record<string, string>> = {}) {
  const consumer = createTemporaryProject({
    "package.json": JSON.stringify({ name: "consumer", type: "module" }),
    ".git/HEAD": "",
    ".config/metalbrain.ts": `import { defineConfig } from "${manifest.name}/config";

export default defineConfig({ preferred: ["claude"], compass: "Test." });
`,
    "AGENTS.md": `<!-- @reference ${manifest.name}/sections/shell.md -->\n<!-- @end -->\n`,
    "tsconfig.json": JSON.stringify({
      compilerOptions: {
        module: "nodenext",
        target: "esnext",
        strict: true,
        noEmit: true,
        skipLibCheck: true,
        types: ["node"],
      },
      include: [".config/*.ts", "src/*.ts"],
    }),
    ...files,
  });

  const { stdout } = await run(
    "pnpm",
    [
      "--config.ignore-scripts=true",
      "pack",
      "--json",
      "--pack-destination",
      consumer.root,
    ],
    { cwd: packageRoot, maxBuffer: Infinity },
  );

  const { filename } = JSON.parse(stdout) as { filename: string };

  const installed = consumer.resolve(`node_modules/${manifest.name}`);

  mkdirSync(installed, { recursive: true });

  await run("tar", [
    "-xzf",
    filename,
    "-C",
    installed,
    "--strip-components",
    "1",
  ]);

  for (const name of [
    ...keys(manifest.dependencies),
    "@types/node",
    "typescript",
  ]) {
    const link = consumer.resolve(`node_modules/${name}`);

    mkdirSync(dirname(link), { recursive: true });
    symlinkSync(join(packageRoot, "node_modules", name), link);
  }

  return { consumer, installed };
}

test(
  "the packed package serves a project without engrenage",
  { timeout: workflowTimeout * 2 },
  async () => {
    const { consumer, installed } = await installPacked();

    const cwd = consumer.root;

    const { stdout } = await run(
      process.execPath,
      [
        "--input-type=module",
        "--eval",
        `await Promise.all(${JSON.stringify(modules)}.map((path) => import("${manifest.name}" + path.slice(1))));
const { readModelFacts, readThoroughnessLimits } = await import("${manifest.name}/hooks");
await readModelFacts();
await readThoroughnessLimits();
const lacking = [];
for (const [path, names] of Object.entries(${JSON.stringify(engrenageNames)})) {
  const entry = await import("${manifest.name}/" + path);
  lacking.push(...names.filter((name) => !(name in entry)).map((name) => path + " " + name));
}
const { ownAgents } = await import("${manifest.name}/commands/constants");
console.log(JSON.stringify({ lacking, agents: ownAgents.map(({ name, variables }) => [name, typeof variables.shell]) }));
`,
      ],
      { cwd },
    );

    expect(JSON.parse(stdout)).toEqual({
      lacking: [],
      agents: [["claude", "string"]],
    });

    const program = join(installed, manifest.publishConfig.bin.metalbrain);

    await run(process.execPath, [program, "sync", "--settings"], { cwd });

    expect(consumer.read("AGENTS.md")).toContain("## Shell");
    expect(consumer.read(".claude/settings.json")).toContain("hook claude");

    await run(process.execPath, [program, "sync", "--check"], { cwd });

    await checkTypes(cwd);
  },
);

test(
  "the packed host entry opens without eslint or a project's configuration",
  { timeout: workflowTimeout * 2 },
  async () => {
    const names = [
      "checkProject",
      "fillReference",
      "findDisclosure",
      "findRelatedRecords",
      "getContributionSlots",
      "installSetup",
      "listAgents",
      "listFiles",
      "listGeneratedRules",
      "listMissingSetup",
      "listReferenceFiles",
      "loadLintPlugin",
      "openProject",
      "reportProject",
      "syncProject",
    ];

    const { consumer } = await installPacked({
      ".config/metalbrain.ts": "throw new Error('read');\n",
    });

    const { stdout } = await run(
      process.execPath,
      [
        "--input-type=module",
        "--eval",
        `import { createSurfaceOpener } from ${JSON.stringify(import.meta.resolve("@auaust/nexus/surfaces"))};
const { functions, refusal } = await createSurfaceOpener({ root: process.cwd() }).open("${manifest.name}/hosting/v1", ${JSON.stringify(names)});
if (refusal) throw new Error(refusal.message);
functions.listAgents();
functions.listFiles();
await functions.getContributionSlots();
console.log(JSON.stringify(Object.keys(await import("${manifest.name}/hosting/v1"))));
`,
      ],
      { cwd: consumer.root },
    );

    expect(JSON.parse(stdout)).toEqual(names);
  },
);

test(
  "the packed package types, builds and checks what another package contributes in code",
  { timeout: workflowTimeout * 2 },
  async () => {
    const { consumer } = await installPacked({
      "package.json": JSON.stringify({
        name: "consumer",
        type: "module",
        exports: {
          "./agents": "./dist/agents.mjs",
          "./metalbrain/sections/*.md": "./metalbrain/sections/*.md",
        },
      }),
      "metalbrain/sections/subject.md": "{{unfilled}}\n",
      "src/agents.ts": `import {
  defineDocument,
  defineInstruction,
  type InstructionDefinition,
  type InstructionDocument,
} from "${manifest.name}/instructions";

const body: InstructionDocument = defineDocument({ text: "sections/subject" });

const subject: InstructionDefinition = defineInstruction({
  kind: "section",
  name: "subject",
  category: "fixture",
  title: "Subject",
  description: "The subject.",
  body,
});

// @ts-expect-error a kind no instruction has
defineInstruction({ ...subject, kind: "unknown" });

export default { instructions: { version: "2.0", entries: [subject] } };
`,
      "src/check.ts": `import { findContributionViolations } from "${manifest.name}/instructions/check";

const violations: readonly string[] = await findContributionViolations({
  name: "consumer",
  root: process.cwd(),
});

console.log(JSON.stringify(violations));
`,
    });

    const cwd = consumer.root;

    await checkTypes(cwd);

    await build({
      config: false,
      cwd,
      entry: ["src/agents.ts"],
      deps: { alwaysBundle: [/./u] },
      dts: false,
      logLevel: "silent",
    });

    const built = consumer.read("dist/agents.mjs");

    expect(built).toContain("function defineInstruction");
    expect(built).not.toMatch(/^import|mdast|micromark/mu);

    const { stdout } = await run(process.execPath, ["src/check.ts"], { cwd });

    expect(JSON.parse(stdout)).toEqual([
      "sections/subject: nothing fills {{unfilled}}",
    ]);
  },
);
