import { spawnSync } from "node:child_process";

import { expect, test, vi } from "vitest";

import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { defineConfig, loadConfig } from "#workflows/config";
import { createMetalbrainConfig } from "#workflows/config/factories/createMetalbrainConfig.ts";

test("fills the options a config leaves unset, ignoring `package.json`", async () => {
  const project = createTemporaryProject({
    ".git/HEAD": "",
    ".config/metalbrain.ts": `export default {
  preferred: ["claude"],
  github: { repository: "https://github.com/acme/site", labels: { Bug: "Broken." } },
};
`,
    "packages/site/package.json": JSON.stringify({
      repository: "acme/other",
    }),
  });

  const config = await loadConfig(project.resolve("packages/site"));

  expect(config).toMatchObject({
    root: project.root,
    file: project.resolve(".config/metalbrain.ts"),
  });

  expect(await config?.loadAgents()).toMatchObject({
    preferred: ["claude"],
    compass: undefined,
    claudeSettings: undefined,
  });

  expect(await config?.loadGithub()).toMatchObject({
    repository: "acme/site",
    repositories: {},
    planning: false,
    labels: {
      Bug: { description: "Broken.", color: expect.any(String) },
    },
  });
});

test("takes the nearest config, never one above the Git root", async () => {
  const project = createTemporaryProject({
    ".config/metalbrain.ts": "export default {};\n",
    "repository/.git/HEAD": "",
    "repository/source/.gitkeep": "",
    "repository/nested/.config/metalbrain.ts": "export default {};\n",
  });

  expect(
    await loadConfig(project.resolve("repository/source")),
  ).toBeUndefined();

  expect(await loadConfig(project.resolve("repository/nested"))).toMatchObject({
    root: project.resolve("repository/nested"),
  });
});

test("takes the nearest config however far up outside a repository", async () => {
  const project = createTemporaryProject({
    ".config/metalbrain.ts": "export default {};\n",
    "packages/site/source/.gitkeep": "",
  });

  expect(
    await loadConfig(project.resolve("packages/site/source")),
  ).toMatchObject({ root: project.root });
});

test.each([
  ['{ compas: "Sells shoes." }', /metalbrain\.ts[\s\S]*compas/u],
  [
    '{ host: { format: "prettier" } }',
    /metalbrain\.ts: host\.format [\s\S]*function/u,
  ],
])("names the file and key of the invalid %s", async (input, message) => {
  const project = createTemporaryProject({
    ".config/metalbrain.ts": `export default ${input};\n`,
  });

  const config = await loadConfig(project.root);

  await expect(config?.validate()).rejects.toThrow(message);
});

test("lists every mistake of a config, each naming its file and option", async () => {
  const project = createTemporaryProject({
    ".config/metalbrain.ts": `export default {
  outputLimit: "many",
  citations: { lasting: [1] },
  github: () => ({
    planning: "on",
    repositories: {
      "my.app": { repository: "acme/app", visibility: "public" },
      lib: { repository: "acme/lib", visibility: "secret" },
    },
  }),
  extensions: ["./subject"],
  host: { format: "prettier" },
};
`,
  });

  const config = await loadConfig(project.root);

  const { message } = await config!.validate().then(
    () => {
      return new Error("accepted");
    },
    (error: Error) => error,
  );

  for (const option of [
    "outputLimit",
    "citations.lasting.0",
    "github.planning",
    "github.repositories.lib.visibility",
    "github.repositories is invalid: Short name `my.app`",
    "extensions.0",
    "host.format",
  ]) {
    expect(message).toContain(
      `${project.resolve(".config/metalbrain.ts")}: ${option} `,
    );
  }
});

test("refuses a short name no reference can hold, taking one that drops a repository", async () => {
  function validate(repositories: object) {
    return createMetalbrainConfig({
      root: "/project",
      file: "metalbrain.ts",
      input: {
        outputLimit: "many",
        github: { repositories },
      },
    }).validate();
  }

  await expect(
    validate({
      "my.app": { repository: "acme/app", visibility: "public" },
    }),
  ).rejects.toThrow(
    /outputLimit[\s\S]*metalbrain\.ts: github\.repositories is invalid: Short name `my\.app`/u,
  );

  await expect(validate({ "my.app": false })).rejects.not.toThrow("my.app");
});

test("asks a config written for 0.1.0 for each repository's visibility", async () => {
  const config = createMetalbrainConfig({
    root: "/project",
    file: "metalbrain.ts",
    input: {
      github: {
        repositories: {
          app: "acme/app",
          lib: "https://github.com/acme/lib",
          old: false,
          kit: { repository: "acme/kit", visibility: "public" },
        },
      },
    },
  });

  await expect(config.loadGithub()).rejects.toThrow(
    /metalbrain\.ts: github\.repositories\.app .*the visibility of `acme\/app`.*`github\.repositories\.app\.visibility`\n.*the visibility of `acme\/lib`.*`github\.repositories\.lib\.visibility`$/u,
  );
});

test("states an option's warning once, however often it is read", async () => {
  const config = createMetalbrainConfig({
    root: "/project",
    file: "/project/.config/metalbrain.ts",
    input: {
      citations: { lasting: ["a.md", "a.md"] },
    },
  });

  await config.validate();

  await config.loadAgents();

  expect(config.findings()).toEqual([
    expect.objectContaining({
      severity: "warning",
      message: expect.stringMatching(
        /^\/project\/\.config\/metalbrain\.ts: citations\.lasting .*a\.md/u,
      ),
    }),
  ]);
});

test("ignores a host function it does not know, with a warning naming metalbrain", async () => {
  const format = vi.fn();

  const config = createMetalbrainConfig({
    root: "/project",
    file: "metalbrain.ts",
    input: {
      host: {
        format,
        formatt: format,
        lintEdit: false,
      },
    },
  });

  await config.validate();

  expect(await config.loadHost()).toEqual({ format });

  expect(config.findings()).toEqual([
    expect.objectContaining({
      severity: "warning",
      message: expect.stringMatching(
        /^metalbrain\.ts: host\.formatt .*update @auaust\/metalbrain/u,
      ),
    }),
  ]);
});

test("names the package of a host to update for a function it neither gives nor refuses", async () => {
  const config = createMetalbrainConfig({
    root: "/project",
    file: "metalbrain.ts",
    input: defineConfig({
      host: {
        package: "@acme/host",
        format: (content) => {
          return content;
        },
        lintEdit: false,
      },
    }),
  });

  expect(await config.loadHost()).toEqual({ format: expect.any(Function) });

  const [finding, ...others] = config.findings();

  expect(others).toEqual([]);

  expect(finding?.message).toMatch(
    /^metalbrain\.ts: host .*`checkStop`.*update @acme\/host$/u,
  );

  expect(finding?.message).not.toMatch(/`(?:format|lintEdit)`/u);
});

test("leaves out the options a host states and metalbrain does not know, warning once of each", async () => {
  const computeFuture = vi.fn();

  const config = createMetalbrainConfig({
    root: "/project",
    file: "metalbrain.ts",
    input: {
      futureOption: computeFuture,
      claudePermissions: () => {
        return {
          deny: ["Read"],
          ask: [],
          allow: [],
        };
      },
      citations: {
        lasting: { append: ["a.md"], replace: ["b.md"] },
      },
      github: {
        repositories: {
          lib: {
            repository: "acme/lib",
            visibility: "public",
            branch: "main",
          },
        },
      },
      extensions: ["@acme/ui"],
      host: {
        package: "@acme/host",
        listBinaryTraps: false,
      },
    },
  });

  await config.validate();

  expect(await config.loadAgents()).toMatchObject({
    claudePermissions: { deny: ["Read"] },
    citations: { lasting: expect.arrayContaining(["a.md"]) },
  });

  expect(await config.loadGithub()).toMatchObject({
    repositories: {
      lib: { visibility: "public" },
    },
  });

  expect(computeFuture).not.toHaveBeenCalled();

  const unknown = config.findings().filter(({ kind }) => kind === "unknown");

  expect(unknown.map(({ option }) => option.join(".")).toSorted()).toEqual([
    "citations.lasting.replace",
    "claudePermissions.allow",
    "claudePermissions.ask",
    "futureOption",
    "github.repositories.lib.branch",
  ]);

  for (const { severity, message } of unknown) {
    expect(severity).toBe("warning");

    expect(message).toMatch(
      /^metalbrain\.ts: .*update @auaust\/metalbrain.*update @acme\/host$/u,
    );
  }
});

test.each([
  [
    {
      futureOption: true,
    },
    /futureOption/u,
  ],
  [
    {
      claudePermissions: { ask: [] },
    },
    /claudePermissions\.ask/u,
  ],
  [
    {
      host: {},
      claudePermissions: { ask: [], deny: 1 },
    },
    /permissions\.deny/iu,
  ],
])(
  "refuses %o, a mistake no host's version explains",
  async (input, message) => {
    const config = createMetalbrainConfig({
      root: "/project",
      file: "metalbrain.ts",
      input,
    });

    await expect(config.validate()).rejects.toThrow(message);
  },
);

test("computes only the options asked for, each once", async () => {
  const computeCompass = vi.fn(() => "Sells shoes.");
  const computeGithub = vi.fn();
  const format = vi.fn();

  const config = createMetalbrainConfig({
    root: "/project",
    file: "/project/.config/metalbrain.ts",
    input: defineConfig({
      compass: computeCompass,
      github: computeGithub,
      host: { format },
    }),
  });

  const host = await config.loadHost();

  await host.format?.("content", "a.md");

  expect(format).toHaveBeenCalledWith("content", "a.md");
  expect(computeCompass).not.toHaveBeenCalled();

  expect(await config.loadAgents()).toMatchObject({ compass: "Sells shoes." });

  await config.loadAgents();

  expect(computeCompass).toHaveBeenCalledOnce();
  expect(computeGithub).not.toHaveBeenCalled();
});

// @debt asserts which modules load, an implementation detail, instead of behaviour
test(
  "reads every option without loading issue code",
  () => {
    const project = createTemporaryProject({
      ".git/HEAD": "",
      ".config/metalbrain.ts": 'export default { github: { repository: "acme/site", labels: { Bug: "Broken." } } };\n',
    });

    const script = `
import { registerHooks } from "node:module";
registerHooks({ load(url, context, next) { console.log(url); return next(url, context); } });
const { loadConfig } = await import("#workflows/config");
const config = await loadConfig(process.argv[1]);
await config.validate();
await config.loadHost();
`;

    const { status, stdout, stderr } = spawnSync(
      process.execPath,
      ["--input-type=module", "--eval", script, project.root],
      { encoding: "utf-8" },
    );

    expect(stderr).toBe("");
    expect(status).toBe(0);
    expect(stdout).toContain("/src/tools/github/");
    expect(stdout).toContain("/src/tools/planning/options/");
    expect(stdout).not.toMatch(/\/src\/tools\/planning\/(?!options\/)/);
  },
  binaryTimeout,
);
