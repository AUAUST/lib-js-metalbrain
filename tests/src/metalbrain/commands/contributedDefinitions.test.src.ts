import { expect, test } from "vitest";

import { entries as listEntries, mapValues } from "@auaust/toolkit/object";

import {
  createConfigProvider,
  loadInstructionInputs,
  writeInstructionFiles,
} from "#metalbrain/commands";
import { agentFileParts } from "#metalbrain/commands/constants";
import { listUnresolvedFindings } from "#metalbrain/commands/operations/listUnresolvedFindings.ts";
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
  entries = definitions,
  texts = {},
  others = {},
}: {
  choices?: Readonly<Record<string, boolean>>;
  files?: Readonly<Record<string, string>>;
  entries?: readonly object[];
  texts?: Readonly<Record<string, string>>;
  others?: Readonly<
    Record<
      string,
      {
        readonly entries: readonly object[];
        readonly texts: Readonly<Record<string, string>>;
      }
    >
  >;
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
        ...mapValues(others, () => true),
      },
    })};\n`,
    ...renderInstructionPackage(
      name,
      {
        instructions: { version: "2.0", entries },
      },
      {
        "skills/guide.md": "Read {{details}}.\n\n{{#absent}}\nAbsent.\n{{/absent}}\n\n{{#present}}\nPresent.\n{{/present}}\n\n{{^limits}}\nNo limit.\n{{/limits}}\n",
        "skills/guide/details.md": "Be {{subject}}.\n",
        "agents/idle.md": "Idle.\n",
        "rules/subject.md": "Know the subject.\n",
        "sections/subject.md": "A {{subject}}.\n",
        ...texts,
      },
    ),
    ...Object.assign(
      {},
      ...listEntries(others).map(([other, contributed]) => {
        return renderInstructionPackage(
          other,
          {
            instructions: { version: "2.0", entries: contributed.entries },
          },
          contributed.texts,
        );
      }),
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

const publisher = "@fixtures/publisher";

function reference(document: string, owner = publisher) {
  return { package: owner, document };
}

function createReader(slots: object) {
  return {
    ...described,
    kind: "skill",
    name: "reader",
    body: { text: "skills/reader", slots },
  };
}

const publishing = {
  [publisher]: {
    entries: [
      {
        kind: "document",
        name: "method",
        formerNames: ["way"],
        text: "shared/method",
        slots: {
          detail: {
            kind: "place",
            document: { text: "sections/detail" },
          },
        },
      },
      {
        kind: "document",
        name: "unread",
        text: "shared/unread",
      },
    ],
    texts: {
      "shared/method.md": "Method: {{detail}}\n",
      "shared/unread.md": "Unread.\n",
      "sections/detail.md": "in steps.\n",
    },
  },
};

test("a document a package publishes installs beside the skill reading it, and nowhere unread", async () => {
  const project = createProject({
    choices: {},
    entries: [
      ...definitions,
      createReader({
        method: {
          kind: "read",
          need: "always",
          documents: [reference("way")],
        },
        placed: {
          kind: "place",
          document: reference("method"),
        },
        installed: {
          kind: "condition",
          test: { kind: "document", ...reference("method") },
        },
        unread: {
          kind: "condition",
          test: { kind: "document", ...reference("unread") },
        },
        present: {
          kind: "condition",
          test: { kind: "file", file: "package.json" },
        },
        missing: {
          kind: "condition",
          test: { kind: "file", file: "missing.md" },
        },
      }),
    ],
    texts: {
      "skills/reader.md": "Read {{method}}.\n\n{{placed}}\n\n{{#installed}}\nInstalled.\n{{/installed}}\n\n{{#unread}}\nUnread.\n{{/unread}}\n\n{{#present}}\nPresent.\n{{/present}}\n\n{{#missing}}\nMissing.\n{{/missing}}\n",
    },
    others: publishing,
  });

  const { source, inputs } = await sync(project);

  await addAgentSkills(inputs, ["reader"]);

  await writeInstructionFiles(source, agentFileParts);

  await source.settleWrites();

  expect(project.read(".claude/skills/reader/SKILL.md")).toContain(
    "Read `.claude/skills/reader/method.md`.\n\nMethod: in steps.\n\nInstalled.\n\nPresent.\n",
  );

  expect(project.read(".claude/skills/reader/method.md")).toContain(
    "Method: in steps.",
  );

  expect(() => project.read(".claude/skills/reader/unread.md")).toThrow(
    "ENOENT",
  );

  expect(await listUnresolvedFindings(source)).toEqual([]);
});

test("a definition naming something unknown is left out with one warning, the others installing", async () => {
  const unknown = {
    placed: {
      kind: "place",
      document: reference("absent"),
    },
    extension: {
      kind: "condition",
      test: {
        kind: "extension",
        package: publisher,
        name: "undeclared",
      },
    },
    fact: {
      kind: "fact",
      package: metalbrain,
      name: "absent-fact",
    },
    limits: {
      kind: "fact",
      package: metalbrain,
      name: "agent-limits",
      args: ["nobody"],
    },
  };

  const texts = { "skills/reader.md": "{{placed}}\n" };

  const project = createProject({
    entries: [
      ...definitions.filter(({ kind }) => kind !== "section"),
      createReader(unknown),
      {
        ...described,
        kind: "section",
        name: "subject",
        body: {
          text: "sections/subject",
          slots: { subject: unknown.fact },
        },
      },
    ],
    texts,
    others: publishing,
    files: {
      ".claude/skills/reader/SKILL.md": `<!-- @reference ${name}/metalbrain/skills/reader.md -->\n\nOld.\n\n<!-- @end -->\n`,
    },
  });

  const { source, inputs } = await sync(project);

  const findings = await listUnresolvedFindings(source);

  expect(findings.map(({ message }) => message)).toEqual([
    `The agent skill "reader" of ${name} is left out, naming the unknown document "absent" of ${publisher}, extension "undeclared" of ${publisher}, fact "absent-fact" of ${metalbrain}, agent "nobody" of the fact "agent-limits". Update ${publisher}. Update ${metalbrain}. Update the package registering the agent "nobody".`,
    `The agent section "subject" of ${name} is left out, naming the unknown fact "absent-fact" of ${metalbrain}. Update ${metalbrain}.`,
  ]);

  await addAgentSkills(inputs, ["guide"]);

  await writeInstructionFiles(source, agentFileParts);

  await source.settleWrites();

  expect(project.read(".claude/skills/guide/SKILL.md")).toContain("Present.");
  expect(project.read("AGENTS.md")).not.toContain("{{");

  expect(() => project.read(".claude/skills/reader/SKILL.md")).toThrow(
    "ENOENT",
  );
});

test("an agent with a body of its own goes once left out, and a section is filled no more", async () => {
  const idle = ".claude/agents/idle.md";

  const project = createProject({
    choices: {},
  });

  const { source } = await sync(project);

  await writeInstructionFiles(source, agentFileParts);

  await source.settleWrites();

  expect(project.read(idle)).toContain("Idle.");

  const without = createProject({
    choices: { "agent/idle": false, "section/subject": false },
    files: { [idle]: project.read(idle) },
  });

  const removed = await sync(without);

  await writeInstructionFiles(removed.source, agentFileParts);

  await removed.source.settleWrites();

  expect(() => without.read(idle)).toThrow("ENOENT");
  expect(without.read("AGENTS.md")).not.toContain("{{");
});
