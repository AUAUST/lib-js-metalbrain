import { realpath, rename, symlink } from "node:fs/promises";
import { pathToFileURL } from "node:url";

import { describe, expect, test } from "vitest";

import { addAgentRules, getSharedFiles } from "#instructions";
import { addAgentSkills } from "#runtimes";
import { workflowTimeout } from "#tests/constants.ts";
import { createTestReporter } from "#tests/doubles/createTestReporter.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { defineEntries } from "#tests/helpers/defineEntries.ts";
import { refuseFallback } from "#tests/helpers/refuseFallback.ts";
import { renderInstructionPackage } from "#tests/helpers/renderInstructionPackage.ts";
import { renderRulePackage } from "#tests/helpers/renderRulePackage.ts";
import {
  checkAgentFiles,
  createConfigProvider,
  listFeatures,
  listGeneratedRules,
  loadInstructionInputs,
  loadInstructionRegistry,
  writeInstructionFiles,
} from "#workflows/commands";
import { agentFileParts } from "#workflows/commands/constants";

const name = "@fixtures/subject";

const directory = `node_modules/${name}`;

const body = "Know the subject.\n";

const contributed = defineEntries([
  { kind: "rule", name: "subject" },
  { kind: "skill", name: "guide" },
]);

const { entries } = contributed;

function createProject({
  extensions,
  planning = false,
  instructions = contributed,
  statement = {},
  files = {},
  installed = {},
  host = "{}",
}: {
  extensions: unknown;
  planning?: boolean;
  instructions?: unknown;
  statement?: object;
  files?: Readonly<Record<string, string>>;
  installed?: Readonly<Record<string, string>>;
  host?: string;
}) {
  return createTemporaryProject({
    ".git/HEAD": "",
    "package.json": '{"type":"module"}',
    ".config/metalbrain.mjs": `export default { ...${JSON.stringify({
      preferred: ["claude"],
      github: { repository: "acme/site", planning },
      extensions,
    })}, host: ${host} };\n`,
    ".claude/rules/planning-sheet.md": "",
    ...renderInstructionPackage(
      name,
      instructions === null ? {} : { instructions, ...statement },
      {
        "rules/subject.md": body,
        "skills/guide.md": body,
        ...files,
      },
    ),
    ...installed,
  });
}

function loadSource(project: ReturnType<typeof createProject>) {
  const provider = createConfigProvider({
    loadFallback: refuseFallback,
    getReporter: createTestReporter,
  });

  return provider.load(project.root);
}

async function listActive(project: ReturnType<typeof createProject>) {
  const registry = await loadInstructionRegistry(await loadSource(project));

  return registry
    .filter(({ active }) => active)
    .map(({ entry }) => `${entry.kind}/${entry.name}`);
}

describe("the packages metalbrain's config lists", () => {
  test("contribute the instructions the config takes, installed and rendered", async () => {
    const project = createProject({
      extensions: [
        name,
        {
          [name]: {
            "agents.instructions": { guide: false },
          },
        },
      ],
    });

    const source = await loadSource(project);

    const active = await listActive(project);

    expect(active).toContain("rule/subject");
    expect(active).not.toContain("skill/guide");
    expect(await listFeatures(source)).toContain(name);

    await addAgentRules(await loadInstructionInputs(source), ["subject"]);

    await source.settleWrites();

    expect(project.read(".claude/rules/subject.md")).toContain(
      `<!-- @reference ${name}/metalbrain/rules/subject.md -->\n\nKnow the subject.`,
    );
  });

  test("are left out in the former form, with a warning to update their package", async () => {
    const project = createProject({
      extensions: [name],
      instructions: [
        {
          kind: "rule",
          name: "subject",
          category: "fixture",
        },
      ],
    });

    expect(await listActive(project)).not.toContain("rule/subject");

    const findings = await (await loadSource(project)).loadFindings();

    expect(findings).toMatchObject([
      {
        source: name,
        message: expect.stringMatching(
          /versions before 2\.0 being no longer read.*Update @fixtures\/subject\.$/u,
        ),
      },
    ]);
  });

  test("are left out alone, with a warning, in a version metalbrain does not read", async () => {
    const project = createProject({
      extensions: [
        name,
        {
          [name]: {
            "agents.instructions": { guide: false },
          },
        },
      ],
      planning: true,
      instructions: {
        version: "3.0",
        entries,
      },
    });

    const active = await listActive(project);

    expect(active).toContain("skill/planning");
    expect(active).not.toContain("rule/subject");

    const findings = await (await loadSource(project)).loadFindings();

    expect(findings.map(({ message }) => message)).toEqual([
      expect.stringMatching(/version 3\.0.*Update @auaust\/metalbrain\.$/u),
    ]);
  });

  test("lose alone the instruction holding a part metalbrain does not know, with a warning", async () => {
    const [rule, skill] = entries;

    const project = createProject({
      extensions: {
        [name]: {
          "agents.instructions": { guide: false },
        },
      },
      instructions: {
        version: "2.3",
        entries: [
          rule,
          {
            ...skill,
            title: "Guide",
            description: "Guides.",
            body: {
              text: "skills/guide",
              slots: {
                later: { kind: "later" },
              },
            },
          },
        ],
      },
    });

    const active = await listActive(project);

    expect(active).toContain("rule/subject");
    expect(active).not.toContain("skill/guide");

    const findings = await (await loadSource(project)).loadFindings();

    expect(findings.map(({ message }) => message)).toEqual([
      expect.stringMatching(
        /entry 2 is refused.*Update @auaust\/metalbrain\.$/u,
      ),
    ]);

    expect(findings.map(({ source }) => source)).toEqual([name]);
  });

  test("keep out an instruction chosen by the bare name of one left out", async () => {
    const [rule] = entries;

    const active = await listActive(
      createProject({
        extensions: {
          [name]: {
            "agents.instructions": { subject: false },
          },
        },
        instructions: {
          version: "2.3",
          entries: [
            rule,
            {
              kind: "later",
              name: "subject",
            },
          ],
        },
      }),
    );

    expect(active).not.toContain("rule/subject");
  });

  test("stop on a former name two instructions claim until one is left out", async () => {
    const instructions = defineEntries([
      {
        kind: "rule",
        name: "subject",
        formerNames: ["topic"],
        readers: { "skills/manual": "always" },
      },
      {
        kind: "rule",
        name: "matter",
        formerNames: ["topic"],
      },
      {
        kind: "skill",
        name: "guide",
        formerNames: ["manual"],
      },
    ]);

    const files = { "rules/matter.md": body };

    await expect(
      loadSource(
        createProject({
          extensions: [name],
          instructions,
          files,
        }),
      ),
    ).rejects.toThrow(/"rule\/topic" is a former name of both/u);

    const project = createProject({
      extensions: {
        [name]: {
          "agents.instructions": { "rule/matter": false },
        },
      },
      instructions,
      files,
    });

    const registry = await loadInstructionRegistry(await loadSource(project));

    expect(
      registry.find(({ entry }) => entry.name === "guide")?.readings,
    ).toEqual({ "rules/subject": "always" });
  });

  test("are read from the module the host locates, in place of an unusable export", async () => {
    const project = createProject({
      extensions: [name],
      instructions: null,
      host: `{ locateExport: (_name, path) => path === "agents" ? new URL("../source.mjs", import.meta.url).pathname : undefined }`,
    });

    project.write(
      "source.mjs",
      `export default ${JSON.stringify({ instructions: contributed })};`,
    );

    expect(await listActive(project)).toContain("rule/subject");
  });

  test("take the rules a package generates for the project, unless turned off by name", async () => {
    const generators = "@fixtures/generators";
    const rule = ".claude/rules/map.md";

    const load = "async (project) => [{ name: 'map', text: JSON.stringify(project) }]";

    async function write(
      extensions: unknown,
      rules = `{ version: "1.0", entries: [{ name: "map", load: ${load} }] }`,
    ) {
      const project = createTemporaryProject({
        ".git/HEAD": "",
        "package.json": '{"type":"module"}',
        ".config/metalbrain.mjs": `export default ${JSON.stringify({
          preferred: ["claude"],
          extensions,
        })};`,
        ...renderRulePackage(generators, rules),
      });

      const source = await loadSource(project);

      await writeInstructionFiles(source, ["generated-rules"]);

      return { source, root: project.root };
    }

    const { source, root } = await write([generators]);

    expect(JSON.parse((await source.filesystem.read(rule)) ?? "")).toEqual({
      root,
      rulesDirectory: ".claude/rules",
    });

    const off = await write({
      [generators]: {
        "agents.rules": { map: false },
      },
    });

    expect(await off.source.filesystem.read(rule)).toBeUndefined();

    const newer = await write([generators], '{ version: "2.0", entries: [] }');

    expect(await newer.source.loadFindings()).toEqual([
      expect.objectContaining({ kind: "newer", source: generators }),
    ]);

    await expect(
      write([generators], '[{ name: "map", load: "map.js" }]'),
    ).rejects.toThrow("Expected a function listing the rules to write");

    await expect(write([generators], "undefined")).rejects.toThrow(
      "neither a list nor an object holding `entries`",
    );
  });

  test("leave planning's instructions and sheet to the choices on it", async () => {
    const planning = "@auaust/metalbrain/planning";
    const sheet = ".claude/rules/planning-sheet.md";

    const taken = createProject({ extensions: [], planning: true });

    expect(await listActive(taken)).toContain("skill/planning");

    expect([
      ...(await listGeneratedRules(await loadSource(taken))).keys(),
    ]).toEqual([sheet]);

    const refused = createProject({
      planning: true,
      extensions: {
        [planning]: {
          "agents.instructions": { planning: false },
          "agents.rules": false,
        },
      },
    });

    const active = await listActive(refused);

    expect(active).toContain("rule/github");
    expect(active).not.toContain("skill/planning");

    expect(await listGeneratedRules(await loadSource(refused))).toEqual(
      new Map(),
    );
  });

  test.each([
    [
      "a missing package",
      {
        extensions: ["@fixtures/absent"],
      },
      /"@fixtures\/absent".* is not installed; install it, or remove it/u,
    ],
    [
      "a package without instructions",
      {
        extensions: [name],
        instructions: null,
      },
      /"@fixtures\/subject", to fix there or remove[\s\S]*holds none of: instructions/u,
    ],
    [
      "a malformed instruction",
      {
        extensions: [name],
        instructions: {
          version: "2.0",
          entries: [{ kind: "rules", name: "subject" }],
        },
      },
      /@fixtures\/subject [\s\S]*`agents\.instructions`[\s\S]*entry 1 is refused, `kind`/u,
    ],
    [
      "a choice on an entry the package lacks",
      {
        extensions: {
          [name]: {
            "agents.instructions": { tour: false },
          },
        },
      },
      /names "tour": no entry has that name; entries: rule\/subject, skill\/guide/u,
    ],
    [
      "a path in place of a package name",
      {
        extensions: ["./subject"],
      },
      /Expected an npm package name/u,
    ],
  ])("fail on %s", async (_, options, message) => {
    await expect(loadSource(createProject(options))).rejects.toThrow(message);
  });
});

describe("a listed package shipping a text it does not register", () => {
  const files = { "rules/unregistered.md": body, "shared/handoffs.md": body };

  test("fails, naming the text", async () => {
    const project = createProject({ extensions: [name], files });

    await expect(listActive(project)).rejects.toThrow(
      `No instruction entry registers ${name}/metalbrain/rules/unregistered.md`,
    );
  });

  test("passes once it states `shipsOthers`, offering only what it registers", async () => {
    const project = createProject({
      extensions: [name],
      files,
      statement: { shipsOthers: true },
    });

    const active = await listActive(project);

    expect(active).toEqual(
      expect.arrayContaining(["rule/subject", "skill/guide"]),
    );

    expect(active).not.toContain("rule/unregistered");

    const inputs = await loadInstructionInputs(await loadSource(project));

    const shared = await getSharedFiles(inputs);

    expect(shared.map(({ reference }) => reference)).not.toContain(
      `${name}/metalbrain/shared/handoffs.md`,
    );
  });

  test("fails on a `shipsOthers` which is no boolean", async () => {
    const project = createProject({
      extensions: [name],
      statement: { shipsOthers: "yes" },
    });

    await expect(loadSource(project)).rejects.toThrow(
      '"shipsOthers" of its ./agents export must be a boolean',
    );
  });
});

test("a listed package installed through a symlink is known by its real root", async () => {
  const project = createProject({ extensions: [name] });

  const store = project.resolve("store");

  await rename(project.resolve(directory), store);

  await symlink(store, project.resolve(directory));

  const { packages } = await (await loadSource(project)).loadContributions();

  expect(packages.map(({ root }) => root)).toContainEqual(
    pathToFileURL(`${await realpath(store)}/`),
  );
});

describe("what a package installed", () => {
  const generators = "@fixtures/generators";

  const installed = [
    ".claude/rules/subject.md",
    ".claude/rules/map.md",
    ".claude/skills/guide/SKILL.md",
    ".config/metalbrain/word-caps.json",
  ];

  const [rule, skill] = entries;

  const later = {
    ...skill,
    title: "Guide",
    description: "Guides.",
    body: { text: "skills/guide" },
  };

  async function sync({
    instructions,
    rules = "1.0",
    text = body,
    extensions = [name, generators],
    files = {},
    install = false,
  }: {
    instructions: unknown;
    rules?: string;
    text?: string;
    extensions?: readonly string[];
    files?: Readonly<Record<string, string>>;
    install?: boolean;
  }) {
    const project = createProject({
      extensions,
      instructions,
      files: {
        "rules/subject.md": text,
        "skills/guide.md": text,
      },
      installed: {
        "AGENTS.md": "# Agents\n",
        "CLAUDE.md": "@AGENTS.md\n",
        ...renderRulePackage(
          generators,
          `{ version: "${rules}", entries: [{ name: "map", load: async () => [{ name: "map", text: "The map." }] }] }`,
        ),
        ...files,
      },
    });

    const source = await loadSource(project);

    if (install) {
      const inputs = await loadInstructionInputs(source);

      await addAgentRules(inputs, ["subject"]);

      await addAgentSkills(inputs, ["guide"]);
    }

    await writeInstructionFiles(source, agentFileParts);

    const failures = await checkAgentFiles(source, {
      checks: ["citations", "fragment-files", "readings", "word-caps"],
    });

    await source.settleWrites();

    const found = Object.fromEntries(
      installed.flatMap((file) => {
        try {
          return [[file, project.read(file)]];
        } catch {
          return [];
        }
      }),
    );

    return {
      found,
      failures,
      findings: await source.loadFindings(),
    };
  }

  test(
    "stays as it is while unread, and updates once read again",
    { timeout: workflowTimeout },
    async () => {
      const { found: before, failures } = await sync({
        instructions: contributed,
        install: true,
      });

      expect(failures).toEqual([]);
      expect(Object.keys(before)).toEqual(installed);

      const text = body.replace("Know the subject.", "Master the subject.");

      const unread = await sync({
        instructions: { version: "3.0", entries },
        rules: "9.0",
        text,
        files: before,
      });

      expect(unread.found).toEqual(before);
      expect(unread.failures).toEqual([]);

      expect(unread.findings.map(({ source }) => source).toSorted()).toEqual([
        generators,
        name,
      ]);

      const { found: after } = await sync({
        instructions: contributed,
        text,
        files: unread.found,
      });

      expect(Object.keys(after)).toEqual(installed);

      expect(after[".claude/rules/subject.md"]).toContain(
        "Master the subject.",
      );

      expect(after[".claude/skills/guide/SKILL.md"]).toContain(
        "Master the subject.",
      );
    },
  );

  test.each([
    [
      "kind",
      {
        ...later,
        kind: "later",
      },
    ],
    [
      "part",
      {
        ...later,
        body: {
          text: "skills/guide",
          slots: {
            later: { kind: "later" },
          },
        },
      },
    ],
    [
      "form",
      {
        ...later,
        title: { later: "Guide" },
      },
    ],
  ])("stays alone once its entry holds an unknown %s", async (_, entry) => {
    const { found: before } = await sync({
      instructions: contributed,
      install: true,
    });

    const { found, failures } = await sync({
      instructions: { version: "2.3", entries: [entry] },
      files: before,
    });

    const { ".claude/rules/subject.md": dropped, ...kept } = before;

    expect(dropped).toBeDefined();
    expect(found).toEqual(kept);
    expect(failures).toEqual([]);
  });

  test.each([
    { instructions: "3.0", rules: "1.0" },
    { instructions: "2.0", rules: "1.1" },
  ])(
    "stays beside what it contributes that can be read, instructions in $instructions and rules in $rules",
    async (versions) => {
      const load = versions.rules === "1.0"
        ? 'async () => [{ name: "map", text: "The new map." }]'
        : '"map.js"';

      const { found: before } = await sync({
        instructions: contributed,
        install: true,
      });

      const packaged = renderInstructionPackage(
        name,
        {},
        {
          "rules/subject.md": "",
          "skills/guide.md": "",
        },
      );

      const file = `${directory}/package.json`;
      const manifest = JSON.parse(packaged[file] ?? "") as { exports: object };

      const { found, failures } = await sync({
        instructions: {
          version: versions.instructions,
          entries,
        },
        text: body.replace("Know the subject.", "Master the subject."),
        extensions: [name],
        files: {
          ...before,
          [file]: JSON.stringify({
            ...manifest,
            exports: { ...manifest.exports, "./agents/rules": "./rules.js" },
          }),
          [`${directory}/rules.js`]: `export default { version: "${versions.rules}", entries: [{ name: "map", load: ${load} }] };`,
        },
      });

      const isRead = versions.instructions === "2.0";

      expect(failures).toEqual([]);
      expect(Object.keys(found)).toEqual(installed);

      expect(found[".claude/rules/subject.md"]).toContain(
        isRead ? "Master the subject." : "Know the subject.",
      );

      expect(found[".claude/rules/map.md"]).toContain(
        isRead ? "The map." : "The new map.",
      );
    },
  );

  test("stops the load on an entry its own version does not allow", async () => {
    await expect(
      sync({
        instructions: {
          version: "2.0",
          entries: [
            {
              ...later,
              title: { later: "Guide" },
            },
          ],
        },
      }),
    ).rejects.toThrow(`Update ${name}.`);
  });

  test("goes once its package leaves the config, another left unread", async () => {
    const { found: before } = await sync({
      instructions: contributed,
      install: true,
    });

    const { found } = await sync({
      instructions: { version: "2.0", entries: [rule] },
      rules: "9.0",
      extensions: [generators],
      files: before,
    });

    expect(Object.keys(found)).toEqual([
      ".claude/rules/map.md",
      ".config/metalbrain/word-caps.json",
    ]);
  });
});
