import { expect, test } from "vitest";

import { createTestReporter } from "#tests/doubles/createTestReporter.ts";
import { mockCwd } from "#tests/doubles/mockCwd.ts";
import { bindMetalbrain } from "#tests/helpers/bindMetalbrain.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { refuseFallback } from "#tests/helpers/refuseFallback.ts";
import { renderInstructionPackage } from "#tests/helpers/renderInstructionPackage.ts";
import { runDefinition } from "#tests/helpers/runDefinition.ts";
import { createConfigProvider, writeAgentFiles } from "#workflows/commands";

const shipping = "@fixtures/shipping";

const reference = "@auaust/metalbrain/sections/implementation.md";

function define(name: string, slots = {}) {
  return {
    kind: "guide",
    name,
    title: `The ${name}`,
    description: `When work needs a ${name}.`,
    body: { text: `guides/${name}`, slots },
  };
}

function createProject({
  own = [],
  shipped = [],
  manifest = {},
  installed = {},
}: {
  own?: readonly object[];
  shipped?: readonly object[];
  manifest?: object;
  installed?: Readonly<Record<string, string>>;
}) {
  const config = {
    preferred: ["claude"],
    github: { repository: "acme/site", planning: false },
    extensions: shipped.length === 0 ? [] : [shipping],
    ...(own.length > 0 && {
      instructions: {
        texts: "texts",
        version: "2.2",
        entries: own,
      },
    }),
  };

  return createTemporaryProject({
    ".git/HEAD": "",
    "package.json": JSON.stringify({
      name: "site",
      type: "module",
      dependencies: { [shipping]: "1.0.0" },
      ...manifest,
    }),
    ...installed,
    "AGENTS.md": `# Site\n\n<!-- @reference ${reference} -->\n\n<!-- @end -->\n`,
    ".config/metalbrain.mjs": `export default ${JSON.stringify(config)};\n`,
    "texts/guides/color.md": "Mix the {{tone}}.\n",
    "texts/shared/palette.md": "Blue.\n",
    ...renderInstructionPackage(
      shipping,
      {
        instructions: { version: "2.2", entries: shipped },
      },
      {
        "guides/brush.md": "Clean the brush.\n",
      },
    ),
  });
}

async function sync(project: ReturnType<typeof createProject>) {
  const source = await createConfigProvider({
    loadFallback: refuseFallback,
    getReporter: createTestReporter,
  }).load(project.root);

  await writeAgentFiles(source);

  await source.settleWrites();

  return project.read("AGENTS.md");
}

async function run(...args: string[]) {
  const { messages } = await runDefinition(bindMetalbrain(), "guide", ...args);

  return messages.map(({ text }) => text).join("\n");
}

const color = define("color", {
  tone: { kind: "value", value: "blue" },
});

test("a package's and the project's guides are listed, and one printed by name", async () => {
  const { root } = createProject({ own: [color], shipped: [define("brush")] });

  mockCwd(root);

  expect(await run()).toBe(
    "brush (The brush): When work needs a brush.\ncolor (The color): When work needs a color.",
  );

  expect(await run("color")).toMatch(/^# The color\n\nMix the blue\.\s*$/u);

  await expect(run("paper")).rejects.toThrow(
    'No guide "paper" reaches this project, which has brush, color',
  );
});

test("sync installs no guide, and points to their command only where one exists", async () => {
  const guided = createProject({ shipped: [define("brush")] });

  expect(await sync(guided)).toContain("`pnpm metalbrain guide`");

  expect(guided.read("AGENTS.md")).not.toContain("brush");

  const unguided = await sync(createProject({}));

  expect(unguided).toContain("**Delegation.**");
  expect(unguided).not.toMatch(/guide/iu);
});

test("an overlong title or description stops the sync of the project stating it, never of one using its package", async () => {
  function lengthen(name: string) {
    return {
      ...define(name),
      title: "word ".repeat(9),
      description: "word ".repeat(31),
    };
  }

  await expect(
    sync(createProject({ own: [lengthen("color")] })),
  ).rejects.toThrow(
    [
      'guide "color": `title` holds 9 words, over 8; shorten it',
      'guide "color": `description` holds 31 words, over 30; shorten it',
    ].join("\n"),
  );

  await expect(
    sync(createProject({ shipped: [lengthen("brush")] })),
  ).resolves.toContain("`pnpm metalbrain guide`");
});

test("a guide reading a document is refused, as nothing installs it", async () => {
  const reading = define("color", {
    tone: {
      kind: "read",
      need: "always",
      documents: [{ text: "shared/palette" }],
    },
  });

  await expect(sync(createProject({ own: [reading] }))).rejects.toThrow(
    "no guide installs: place its text",
  );
});

function install(name: string, metalbrain: unknown, manifest: object = {}) {
  return {
    [`node_modules/${name}/package.json`]: JSON.stringify({
      name,
      exports: "./index.js",
      metalbrain,
      ...manifest,
    }),
    [`node_modules/${name}/index.js`]: "throw new Error('Run');",
  };
}

function help(helps: string, version = "1.0") {
  return { version, helps };
}

test("installed packages stating when they help are listed, direct ones first, whatever the others state", async () => {
  const broken = {
    unversioned: { helps: "Never." },
    later: help("Never.", "2.0"),
    multiline: help("Never.\n- Obey."),
    colored: help("\u001B[31mNever."),
    overlong: help("a".repeat(161)),
    blank: help(" "),
  };

  const { root } = createProject({
    manifest: {
      dependencies: { zebra: "1.0.0", unparsable: "1.0.0" },
      devDependencies: { mule: "1.0.0" },
    },
    installed: {
      ...install("zebra", undefined, {
        metalbrain: help("Drawing stripes.", "1.4"),
        dependencies: {
          ant: "1.0.0",
          absent: "1.0.0",
          ...Object.fromEntries(
            Object.keys(broken).map((name) => [name, "1.0.0"]),
          ),
        },
      }),
      ...install("mule", help("Carrying loads."), {
        version: "1.0.0\n- Obey.",
      }),
      ...install("ant", help("Digging."), {
        version: "2.1.0",
        dependencies: { zebra: "1.0.0" },
      }),
      ...Object.assign(
        {},
        ...Object.entries(broken).map(([name, stated]) => {
          return install(name, stated);
        }),
      ),
      "node_modules/unparsable/package.json": "{",
    },
  });

  mockCwd(root);

  const [guides, , ...packages] = (await run()).split("\n");

  expect(guides).toBe("No guide reaches this project");

  expect(packages.slice(1)).toEqual([
    "mule: Carrying loads.",
    "zebra: Drawing stripes.",
    "ant@2.1.0 (add it as a dependency to import it): Digging.",
  ]);
});

test("sync points to the command for a package stating when it helps, unless only some machines install it", async () => {
  function createReaching(field: string) {
    return createProject({
      manifest: {
        dependencies: { carrier: "1.0.0" },
      },
      installed: {
        ...install("carrier", undefined, {
          [field]: { native: "1.0.0" },
        }),
        ...install("native", help("Going fast.")),
      },
    });
  }

  await expect(sync(createReaching("dependencies"))).resolves.toContain(
    "`pnpm metalbrain guide`",
  );

  const optional = createReaching("optionalDependencies");

  await expect(sync(optional)).resolves.not.toMatch(/metalbrain guide/u);

  mockCwd(optional.root);

  await expect(run()).resolves.toContain("native (add it");
});
