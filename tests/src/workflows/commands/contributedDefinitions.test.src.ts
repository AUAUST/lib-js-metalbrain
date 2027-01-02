import { expect, test } from "vitest";

import { entries as listEntries, mapValues } from "@auaust/toolkit/object";

import { addAgentRules, createDefinedEntry } from "#instructions";
import { addAgentSkills } from "#runtimes";
import { createTestReporter } from "#tests/doubles/createTestReporter.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { refuseFallback } from "#tests/helpers/refuseFallback.ts";
import { renderInstructionPackage } from "#tests/helpers/renderInstructionPackage.ts";
import {
  createConfigProvider,
  loadInstructionInputs,
  writeInstructionFiles,
} from "#workflows/commands";
import { agentFileParts } from "#workflows/commands/constants";
import { listUnresolvedFindings } from "#workflows/commands/operations/listUnresolvedFindings.ts";
import { loadMetalbrainProfile } from "#workflows/commands/operations/loadMetalbrainProfile.ts";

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
        readonly version?: string;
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
            instructions: {
              version: contributed.version ?? "2.0",
              entries: contributed.entries,
            },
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
  expect(project.read(helper)).toContain("name: helper\ndescription: Helps.");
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

test("a rule whose globs resolve to none does not apply", async () => {
  const { source } = await sync(createProject());

  const profile = await loadMetalbrainProfile(source);

  const entry = createDefinedEntry({
    ...described,
    kind: "rule",
    name: "owned",
    paths: [
      {
        kind: "fact",
        package: metalbrain,
        name: "owners",
      },
    ],
    body: {
      text: "rules/subject",
    },
  });

  const when = entry.kind === "rule" ? entry.when : undefined;

  expect(when?.(profile)).toBe(true);
  expect(when?.({ ...profile, owners: [] })).toBe(false);
});

test("an instruction turned off needs no text", async () => {
  const project = createProject({
    entries: [
      ...definitions,
      {
        ...described,
        kind: "rule",
        name: "textless",
        body: { text: "rules/textless" },
      },
    ],
    choices: {
      "agent/idle": false,
      "rule/textless": false,
    },
  });

  await expect(sync(project)).resolves.toBeDefined();
});

test("a condition holds for documents other packages' instructions install", async () => {
  function testInstalled(document: string) {
    return {
      kind: "condition",
      test: { kind: "document", ...reference(document, metalbrain) },
    };
  }

  const other = "@fixtures/other";

  const project = createProject({
    entries: [
      ...definitions.filter(({ kind }) => kind !== "section"),
      {
        ...described,
        kind: "section",
        name: "subject",
        body: {
          text: "sections/subject",
          slots: {
            handoffs: testInstalled("handoffs"),
            analysis: testInstalled("analysis"),
            delivery: testInstalled("delivery"),
          },
        },
      },
    ],
    others: {
      [other]: {
        version: "2.0",
        entries: [
          {
            ...described,
            kind: "skill",
            name: "marked",
            body: {
              text: "skills/marked",
              slots: {
                analysis: {
                  kind: "read",
                  documents: [reference("analysis", metalbrain)],
                  need: "always",
                },
              },
            },
          },
        ],
        texts: {
          "skills/marked.md": "Read {{analysis}}.\n",
        },
      },
    },
    texts: {
      "sections/subject.md": "Has{{#handoffs}} handoffs{{/handoffs}}{{#analysis}} analysis{{/analysis}}{{#delivery}} delivery{{/delivery}}.\n",
    },
  });

  const { source, inputs } = await sync(project);

  await addAgentSkills(inputs, ["marked"]);

  await writeInstructionFiles(source, agentFileParts);

  await source.settleWrites();

  expect(project.read("AGENTS.md")).toContain("Has handoffs analysis.");
});

test("one text read with its slots filled in two ways is refused", async () => {
  function readFilled(value: string) {
    return {
      text: "documents/filled",
      slots: {
        word: { kind: "value", value },
      },
    };
  }

  const project = createProject({
    entries: [
      ...definitions.filter(({ kind }) => kind !== "section"),
      createSectionReader(readFilled("one"), readFilled("two")),
    ],
    texts: { "documents/filled.md": "{{word}}\n" },
  });

  await expect(sync(project)).rejects.toThrow(
    `documents/filled of ${name} would install as filled.md in .claude/shared with its slots filled in two ways`,
  );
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

  expect(project.read(".claude/skills/reader/SKILL.md")).toContain("\n\nOld.");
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

function createSectionReader(...documents: readonly object[]) {
  return {
    ...described,
    kind: "section",
    name: "subject",
    body: {
      text: "sections/subject",
      slots: {
        subject: {
          kind: "read",
          need: "condition",
          join: "and",
          documents,
        },
      },
    },
  };
}

const withoutSection = definitions.filter(({ kind }) => kind !== "section");

const shared = ".claude/shared";

test("documents a section and a rule read install once in the shared folder, and go once unread", async () => {
  const rule = {
    ...described,
    kind: "rule",
    name: "steps",
    body: {
      text: "rules/steps",
      slots: {
        method: {
          kind: "read",
          need: "always",
          documents: [reference("method")],
        },
      },
    },
  };

  const project = createProject({
    entries: [
      ...withoutSection,
      createSectionReader(reference("way"), reference("design", metalbrain)),
      rule,
    ],
    texts: { "rules/steps.md": "Follow {{method}}.\n" },
    others: publishing,
  });

  const { source, inputs } = await sync(project);

  await addAgentRules(inputs, ["steps"]);

  await writeInstructionFiles(source, agentFileParts);

  await source.settleWrites();

  expect(project.read("AGENTS.md")).toContain(
    `A \`${shared}/method.md\` and \`${shared}/design.md\`.`,
  );

  expect(project.read(".claude/rules/steps.md")).toContain(
    `Follow \`${shared}/method.md\`.`,
  );

  expect(project.read(`${shared}/method.md`)).toContain("Method: in steps.");

  expect(project.read(`${shared}/design.md`)).toContain(
    `\`${shared}/compatibility.md\``,
  );

  expect(project.read(`${shared}/design.md`)).not.toContain("@shared-file");
  expect(project.read(`${shared}/compatibility.md`)).toContain("Compatibility");

  const again = await sync(project);

  await writeInstructionFiles(again.source, agentFileParts);

  expect(await again.source.checkWrites()).toBe(false);

  const files = ["method.md", "design.md", "compatibility.md"].map((file) => {
    return `${shared}/${file}`;
  });

  const without = createProject({
    files: Object.fromEntries(
      files.map((file) => {
        return [file, project.read(file)];
      }),
    ),
    others: publishing,
  });

  const removed = await sync(without);

  await writeInstructionFiles(removed.source, agentFileParts);

  await removed.source.settleWrites();

  for (const file of files) {
    expect(() => without.read(file), file).toThrow("ENOENT");
  }

  expect(without.read(`${shared}/handoffs.md`)).toContain("# ");
});

test("a rule added brings the documents it reads, which a condition holds for only from then on", async () => {
  const method = {
    kind: "read",
    need: "always",
    documents: [reference("method")],
  };

  const project = createProject({
    entries: [
      ...withoutSection,
      {
        ...described,
        kind: "section",
        name: "subject",
        body: {
          text: "sections/subject",
          slots: {
            installed: {
              kind: "condition",
              test: { kind: "document", ...reference("method") },
            },
          },
        },
      },
      {
        ...described,
        kind: "rule",
        name: "steps",
        body: {
          text: "rules/steps",
          slots: { method },
        },
      },
    ],
    texts: {
      "rules/steps.md": "Follow {{method}}.\n",
      "sections/subject.md": "{{#installed}}\nInstalled.\n{{/installed}}\n{{^installed}}\nElsewhere.\n{{/installed}}\n",
    },
    others: publishing,
  });

  const before = await sync(project);

  await writeInstructionFiles(before.source, agentFileParts);

  await before.source.settleWrites();

  expect(project.read("AGENTS.md")).toContain("Elsewhere.");
  expect(() => project.read(`${shared}/method.md`)).toThrow("ENOENT");

  const added = await sync(project);

  await addAgentRules(added.inputs, ["steps"]);

  await added.source.settleWrites();

  expect(project.read(`${shared}/method.md`)).toContain("Method: in steps.");

  const after = await sync(project);

  await writeInstructionFiles(after.source, agentFileParts);

  await after.source.settleWrites();

  expect(project.read("AGENTS.md")).toContain("Installed.");

  const again = await sync(project);

  await writeInstructionFiles(again.source, agentFileParts);

  expect(await again.source.checkWrites()).toBe(false);
});

test("an agent with a body of its own reads a document in the shared folder", async () => {
  const project = createProject({
    choices: {},
    entries: [
      ...definitions.filter(({ name }) => name !== "idle"),
      {
        kind: "agent",
        name: "idle",
        category: "fixture",
        description: "Idles.",
        body: {
          text: "agents/idle",
          slots: {
            method: {
              kind: "read",
              need: "always",
              documents: [reference("method")],
            },
          },
        },
      },
    ],
    texts: {
      "agents/idle.md": "Read {{method}}.\n",
    },
    others: publishing,
  });

  const { source } = await sync(project);

  await writeInstructionFiles(source, agentFileParts);

  await source.settleWrites();

  expect(project.read(".claude/agents/idle.md")).toContain(
    `Read \`${shared}/method.md\`.`,
  );

  expect(project.read(`${shared}/method.md`)).toContain("Method: in steps.");
});

test("skills read and place metalbrain's documents beside each, under their own references", async () => {
  const reader = createReader({
    design: {
      kind: "read",
      need: "always",
      documents: [reference("design", metalbrain)],
    },
    placed: {
      kind: "place",
      document: reference("review", metalbrain),
    },
  });

  const skills = ["reader", "student"];

  const project = createProject({
    choices: {},
    entries: [
      ...definitions,
      ...skills.map((skill) => {
        return { ...reader, name: skill };
      }),
    ],
    texts: { "skills/reader.md": "Read {{design}}.\n\n{{placed}}\n" },
  });

  const { source, inputs } = await sync(project);

  await addAgentSkills(inputs, skills);

  await writeInstructionFiles(source, agentFileParts);

  await source.settleWrites();

  for (const skill of skills) {
    const directory = `.claude/skills/${skill}`;

    expect(project.read(`${directory}/SKILL.md`)).toContain(
      `Read \`${directory}/design.md\`.\n\n`,
    );

    expect(project.read(`${directory}/design.md`)).toContain(
      `\`${directory}/compatibility.md\``,
    );

    expect(project.read(`${directory}/compatibility.md`)).toContain("# ");

    expect(project.read(`${directory}/design.md`)).toContain(
      `<!-- @reference ${metalbrain}/shared/design.md -->`,
    );
  }
});

test.for([
  {
    place: "beside a skill",
    directory: 'the directory of the skill "reader"',
    texts: { "skills/reader.md": "Read {{read}}.\n" },
    entries: [
      ...definitions,
      createReader({
        read: {
          kind: "read",
          need: "always",
          join: "and",
          documents: [reference("method"), { text: "documents/method" }],
        },
      }),
    ],
  },
  {
    place: "in the shared folder",
    directory: shared,
    texts: {},
    entries: [
      ...withoutSection,
      createSectionReader(reference("method"), {
        text: "documents/method",
      }),
    ],
  },
])(
  "two documents installing under one file name $place are refused",
  async ({ directory, entries, texts }) => {
    const project = createProject({
      entries,
      texts: {
        ...texts,
        "documents/method.md": "Own.\n",
      },
      others: publishing,
    });

    await expect(sync(project)).rejects.toThrow(
      `Two documents would install as method.md in ${directory}: shared/method of ${publisher} and documents/method of ${name}`,
    );
  },
);
