import { expect, test } from "vitest";

import {
  createConfigProvider,
  loadInstructionInputs,
  writeInstructionFiles,
} from "#metalbrain/commands";
import { agentFileParts } from "#metalbrain/commands/constants";
import { addAgentRules } from "#metalbrain/instructions";
import { addAgentSkills } from "#metalbrain/runtimes";
import { createTestReporter } from "#tests/doubles/createTestReporter.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { refuseFallback } from "#tests/helpers/refuseFallback.ts";
import { renderInstructionPackage } from "#tests/helpers/renderInstructionPackage.ts";

const name = "@fixtures/subject";
const metalbrain = "@auaust/metalbrain";

const described = {
  category: "fixture",
  title: "Subject",
  description: "The subject.",
};

const guideBody = {
  text: "skills/guide",
  slots: {
    details: {
      kind: "read",
      need: "always",
      documents: [
        {
          text: "skills/guide/details",
          slots: {
            subject: { kind: "value", value: "detailed" },
          },
        },
      ],
    },
    absent: {
      kind: "condition",
      test: {
        kind: "extension",
        package: "@fixtures/absent",
        name: "@fixtures/absent",
      },
    },
    present: {
      kind: "condition",
      test: {
        kind: "extension",
        package: name,
        name,
      },
    },
    limits: {
      kind: "fact",
      package: metalbrain,
      name: "agent-limits",
      args: ["idle"],
    },
  },
};

const definitions = [
  {
    ...described,
    kind: "skill",
    name: "guide",
    body: guideBody,
  },
  {
    kind: "agent",
    name: "helper",
    category: "fixture",
    description: "Helps.",
    body: guideBody,
  },
  {
    kind: "agent",
    name: "idle",
    category: "fixture",
    description: "Idles.",
    body: { text: "agents/idle" },
  },
  {
    ...described,
    kind: "rule",
    name: "subject",
    paths: [
      {
        kind: "fact",
        package: metalbrain,
        name: "code-files",
      },
    ],
    body: {
      text: "rules/subject",
    },
  },
  {
    ...described,
    kind: "section",
    name: "subject",
    body: {
      text: "sections/subject",
      slots: {
        subject: { kind: "value", value: "section" },
      },
    },
  },
];

function createProject({
  choices = { "agent/idle": false },
  files = {},
}: {
  choices?: Readonly<Record<string, boolean>>;
  files?: Readonly<Record<string, string>>;
} = {}) {
  return createTemporaryProject({
    ...files,
    ".git/HEAD": "",
    "package.json": '{"type":"module"}',
    "AGENTS.md": `<!-- @reference ${name}/metalbrain/sections/subject.md -->\n<!-- @end -->\n`,
    ".config/metalbrain.mjs": `export default ${JSON.stringify({
      preferred: ["claude"],
      github: {
        repository: "acme/site",
        planning: false,
      },
      extensions: {
        [name]: {
          "agents.instructions": choices,
        },
      },
    })};\n`,
    ...renderInstructionPackage(
      name,
      {
        instructions: { version: "2.0", entries: definitions },
      },
      {
        "skills/guide.md": "Read {{details}}.\n\n{{#absent}}\nAbsent.\n{{/absent}}\n\n{{#present}}\nPresent.\n{{/present}}\n\n{{^limits}}\nNo limit.\n{{/limits}}\n",
        "skills/guide/details.md": "Be {{subject}}.\n",
        "agents/idle.md": "Idle.\n",
        "rules/subject.md": "Know the subject.\n",
        "sections/subject.md": "A {{subject}}.\n",
      },
    ),
  });
}

async function sync(project: ReturnType<typeof createProject>) {
  const source = await createConfigProvider({
    loadFallback: refuseFallback,
    getReporter: createTestReporter,
  }).load(project.root);

  const inputs = await loadInstructionInputs(source);

  return { source, inputs };
}

test("definitions a package contributes install, update and go with their slots filled from the project", async () => {
  const project = createProject();
  const skill = ".claude/skills/guide/SKILL.md";
  const details = ".claude/skills/guide/details.md";
  const helper = ".claude/agents/helper.md";
  const rule = ".claude/rules/subject.md";

  const { source, inputs } = await sync(project);

  await addAgentRules(inputs, ["subject"]);

  await addAgentSkills(inputs, ["guide"]);

  await writeInstructionFiles(source, agentFileParts);

  await source.settleWrites();

  const installed = project.read(skill);

  expect(installed).toContain("name: guide\ndescription: The subject.");

  expect(installed).toContain(
    "Read `.claude/skills/guide/details.md`.\n\nPresent.\n\nNo limit.",
  );

  expect(installed).not.toContain("Absent.");
  expect(project.read(details)).toContain("Be detailed.");
  expect(project.read(helper)).toContain("Present.");

  expect(project.read(rule)).toMatch(
    /paths:\n\s+- "?\*\*\/\*"?\n---[^]*Know the subject\./u,
  );

  expect(project.read("AGENTS.md")).toContain("A section.");

  const again = await sync(project);

  await writeInstructionFiles(again.source, agentFileParts);

  expect(await again.source.checkWrites()).toBe(false);

  const without = createProject({
    choices: { "skill/guide": false, "rule/subject": false },
    files: Object.fromEntries(
      [skill, details, helper, rule].map((file) => {
        return [file, project.read(file)];
      }),
    ),
  });

  const removed = await sync(without);

  await writeInstructionFiles(removed.source, agentFileParts);

  await removed.source.settleWrites();

  for (const file of [skill, details, helper, rule]) {
    expect(() => without.read(file), file).toThrow("ENOENT");
  }
});
