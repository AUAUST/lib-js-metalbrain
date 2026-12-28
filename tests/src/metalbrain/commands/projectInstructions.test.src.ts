import { existsSync } from "node:fs";

import { describe, expect, test } from "vitest";

import {
  createConfigProvider,
  locateInstruction,
  writeAgentFiles,
} from "#metalbrain/commands";
import { createTestReporter } from "#tests/doubles/createTestReporter.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { refuseFallback } from "#tests/helpers/refuseFallback.ts";

function define(kind: string, name: string, text = `${kind}s/${name}`) {
  return {
    kind,
    name,
    category: "fixture",
    ...(kind !== "agent" && { title: `The ${name}` }),
    description: `The ${name}.`,
    body: { text },
  };
}

const rule = { ...define("rule", "colors"), paths: ["src/**"] };

const skill = {
  ...define("skill", "paint"),
  body: {
    text: "skills/paint",
    slots: {
      guide: {
        kind: "read",
        documents: [{ text: "shared/guide" }],
        need: "always",
      },
    },
  },
};

const entries = [
  rule,
  skill,
  define("agent", "painter"),
  define("section", "taste"),
];

const texts = {
  "agents-texts/rules/colors.md": "Use blue.\n",
  "agents-texts/skills/paint.md": "Read {{guide}}.\n",
  "agents-texts/shared/guide.md": "The guide.\n",
  "agents-texts/agents/painter.md": "Paint.\n",
  "agents-texts/sections/taste.md": "Have taste.\n",
};

const installedFiles = [
  ".claude/rules/colors.md",
  ".claude/skills/paint/SKILL.md",
  ".claude/skills/paint/guide.md",
  ".claude/agents/painter.md",
];

function configure(options: string) {
  return {
    ".config/metalbrain.mjs": `export default { preferred: ["claude"], github: { repository: "acme/site", planning: false }, ${options} };\n`,
  };
}

function state(stated: readonly object[]) {
  return configure(
    `instructions: { texts: "agents-texts", version: "2.1", entries: ${JSON.stringify(stated)} }`,
  );
}

const base = {
  ".git/HEAD": "",
  "package.json": '{"name":"site","type":"module"}',
  "AGENTS.md": "# Site\n",
};

async function sync(files: Record<string, string>) {
  const project = createTemporaryProject({ ...base, ...files });
  const reporter = createTestReporter();

  const source = await createConfigProvider({
    loadFallback: refuseFallback,
    getReporter: () => reporter,
  }).load(project.root);

  await writeAgentFiles(source);

  await source.settleWrites();

  return {
    project,
    source,
    warnings: reporter.warnings.join("\n"),
  };
}

async function readInstalled() {
  const { project } = await sync({ ...state(entries), ...texts });

  return Object.fromEntries(
    ["AGENTS.md", ...installedFiles].map((file) => {
      return [file, project.read(file)];
    }),
  );
}

describe("the instructions a project states", () => {
  test("install at sync without a command", async () => {
    const { project, source } = await sync({ ...state(entries), ...texts });

    expect(project.read(".claude/rules/colors.md")).toMatch(
      /src\/\*\*[^]*Use blue\./u,
    );

    expect(project.read(".claude/skills/paint/SKILL.md")).toContain("guide.md");

    expect(project.read(".claude/skills/paint/guide.md")).toContain(
      "The guide.",
    );

    expect(project.read(".claude/agents/painter.md")).toContain("Paint.");
    expect(project.read("AGENTS.md")).toMatch(/^# Site\n[^]*Have taste\./u);

    await expect(
      locateInstruction(
        source,
        "#project/rules/colors.md",
        ".claude/rules/colors.md",
      ),
    ).resolves.toEqual({
      source: "agents-texts/rules/colors.md",
      contributor: undefined,
    });
  });

  test("leave with their entry, whether others stay or none", async () => {
    const installed = await readInstalled();

    const { project: one } = await sync({
      ...installed,
      ...state([rule]),
      "agents-texts/rules/colors.md": "Use red.\n",
    });

    expect(one.read(".claude/rules/colors.md")).toContain("Use red.");
    expect(one.read("AGENTS.md")).not.toContain("Have taste.");

    for (const file of installedFiles.slice(1)) {
      expect(existsSync(one.resolve(file))).toBe(false);
    }

    const { project: none } = await sync({
      ...installed,
      ...configure(""),
    });

    expect(none.read("AGENTS.md")).toContain("# Site");

    for (const file of installedFiles) {
      expect(existsSync(none.resolve(file))).toBe(false);
    }
  });

  test("leave files written by hand untouched, naming those in their place", async () => {
    const written = {
      ".claude/rules/colors.md": "By hand.\n",
      ".claude/skills/paint/SKILL.md": "---\nname: paint\n---\n\nBy hand.\n",
      ".claude/agents/painter.md": "---\nname: painter\n---\n\nBy hand.\n",
      ".claude/rules/other.md": "Stated nowhere.\n",
    };

    const { project, warnings } = await sync({
      ...state(entries),
      ...texts,
      ...written,
    });

    for (const [file, content] of Object.entries(written)) {
      expect(project.read(file)).toBe(content);

      expect(warnings.includes(`${file} is written by hand`)).toBe(
        !file.endsWith("other.md"),
      );
    }
  });

  test.each([
    [
      "an unread field",
      [
        {
          ...rule,
          title: 3,
        },
      ],
      /rule "colors"/u,
    ],
    [
      "an unknown fact",
      [
        {
          ...rule,
          paths: [
            {
              kind: "fact",
              package: "@auaust/metalbrain",
              name: "nothing",
            },
          ],
        },
      ],
      /rule "colors".*nothing/u,
    ],
    ["a missing text", [define("rule", "absent")], /absent/u],
    [
      "a fact",
      [
        {
          kind: "fact",
          name: "folder",
          holds: "text",
          description: "It.",
        },
      ],
      /fact "folder"/u,
    ],
    ["the name of a built-in", [define("rule", "git", "rules/colors")], /git/u],
  ])(
    "stop the sync on %s, naming the entry",
    async (_case, stated, message) => {
      await expect(
        sync({
          ...state(stated),
          "agents-texts/rules/colors.md": "Use blue.\n",
        }),
      ).rejects.toThrow(message);
    },
  );

  test("come from its own package once it lists itself", async () => {
    const { project } = await sync({
      ...configure('extensions: ["@acme/site"]'),
      "package.json": JSON.stringify({
        name: "@acme/site",
        type: "module",
        exports: {
          "./agents": "./agents.js",
          "./metalbrain/agents/*.md": "./metalbrain/agents/*.md",
        },
      }),
      "agents.js": `export default ${JSON.stringify({
        instructions: { version: "2.1", entries: [define("agent", "painter")] },
      })};`,
      "metalbrain/agents/painter.md": "Paint.\n",
    });

    expect(project.read(".claude/agents/painter.md")).toContain("Paint.");
  });
});
