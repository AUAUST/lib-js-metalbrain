import { describe, expect, test } from "vitest";

import { map } from "@auaust/toolkit/array";

import { checkClaudeSettings } from "#harnesses/claude";
import { claudeSandbox } from "#harnesses/claude/constants";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { hookCalls } from "#tests/helpers/hookCalls.ts";
import { loadOwnSource } from "#tests/helpers/loadOwnSource.ts";
import { renderInstructionPackage } from "#tests/helpers/renderInstructionPackage.ts";
import { githubSites } from "#tools/github/constants";
import { writeAgentFiles } from "#workflows/commands";
import { hookRoots } from "#workflows/commands/constants";
import { loadHookConditions } from "#workflows/commands/operations/loadHookConditions.ts";

const settingsFile = ".claude/settings.json";

function createProject(options = "", files: Record<string, string> = {}) {
  return createTemporaryProject({
    ".config/metalbrain.mjs": `export default { preferred: ["claude"], ${options} };\n`,
    ...files,
  });
}

async function sync(root: string, settings = false) {
  const source = await loadOwnSource(root);

  await writeAgentFiles(source, { parts: ["settings"], settings });

  return source.filesystem.flush();
}

async function readSynced(
  key: string,
  options: string,
  own?: object,
  files: Record<string, string> = {},
) {
  const project = createProject(options, {
    ...files,
    [settingsFile]: JSON.stringify({ [key]: own }),
  });

  await sync(project.root);

  expect(await sync(project.root)).toEqual([]);

  return (JSON.parse(project.read(settingsFile)) as Record<string, unknown>)[
    key
  ];
}

describe("Claude Code's settings", () => {
  test("take metalbrain's entries beside the project's, once", async () => {
    const project = createProject("", {
      [settingsFile]: '{\n  // Kept by the project.\n  "permissions": {\n    "deny": ["Read(**/.env)"]\n  }\n}\n',
    });

    await sync(project.root);

    const written = project.read(settingsFile);

    expect(written).toContain("// Kept by the project.");
    expect(written).toContain('"Read(**/.env)"');

    expect(written).toContain(
      String.raw`metalbrain hook claude PreToolUse guardToolUse --when '{\"command\":`,
    );

    expect(written).toContain('"subagentPromptCacheTtl": "5m"');

    expect(await sync(project.root)).toEqual([]);
  });

  test("hold what the hooks apply by, outdated once the config states otherwise", async () => {
    function createOptions(limit: number, word: string, functions = "") {
      return `outputLimit: ${limit}, host: { listBinaryTraps: () => [{ words: ["${word}", "skiff"], load() {} }], ${functions} }`;
    }

    async function listOutdated(root: string) {
      const source = await loadOwnSource(root);

      const findings = await checkClaudeSettings(
        source.filesystem,
        hookRoots,
        await loadHookConditions(source),
      );

      return findings
        .filter(({ status }) => status === "conflicting")
        .map(({ message }) => message);
    }

    const project = createProject(createOptions(10, "raft"), {
      [settingsFile]: "{}",
    });

    await sync(project.root);

    const written = project.read(settingsFile);

    expect(written).toContain("limitOutput --limit 10;");
    expect(written).toContain(String.raw`\"words\":[\"raft\",\"skiff\"]`);

    expect(written).toContain(
      String.raw`lintEdit --when '{\"edit\":{\"lint\":{}}}'`,
    );

    const { answers } = await loadHookConditions(
      await loadOwnSource(createProject(createOptions(10, "skiff"), {}).root),
    );

    expect(answers).toMatchObject(hookCalls.conditions);

    expect(await listOutdated(project.root)).toEqual([]);

    const other = createProject(
      createOptions(20, "canoe", 'listLintedEndings: () => [".ts"]'),
      {
        [settingsFile]: written,
      },
    );

    expect(await listOutdated(other.root)).toEqual([
      expect.stringContaining("PreToolUse Bash|Agent|Task|SendMessage"),
      expect.stringContaining("PostToolUse Bash"),
      expect.stringContaining("PostToolUse Edit|MultiEdit|Write"),
    ]);

    await sync(other.root);

    expect(other.read(settingsFile)).toContain(
      String.raw`lintEdit --when '{\"edit\":{\"lint\":{\"endings\":[\".ts\"]}}}'`,
    );
  });

  test("make an agent wait for the hooks answering it, replacing entries it did not wait for", async () => {
    const project = createProject("", { [settingsFile]: "{}" });

    await sync(project.root);

    const written = project.read(settingsFile);

    const settings = JSON.parse(written) as {
      hooks: {
        PostToolUse: { hooks: { command: string; async?: boolean }[] }[];
      };
    };

    const answering = settings.hooks.PostToolUse.flatMap(
      (group) => group.hooks,
    ).filter(({ command }) => /limitOutput|lintEdit/v.test(command));

    expect(answering.map((entry) => entry.async)).toEqual([
      undefined,
      undefined,
    ]);

    for (const entry of answering) {
      entry.async = true;
    }

    const former = createProject("", {
      [settingsFile]: JSON.stringify(settings),
    });

    await sync(former.root);

    const entries = former.read(settingsFile);

    expect(entries.match(/PostToolUse limitOutput;/gv)).toEqual(
      written.match(/PostToolUse limitOutput;/gv),
    );

    expect(entries.match(/"async": *true/gv)).toEqual(
      written.match(/"async": *true/gv),
    );
  });

  test("take the configured subagent cache lifetime over another one", async () => {
    const project = createProject('subagentCacheTtl: "1h"', {
      [settingsFile]: '{\n  "subagentPromptCacheTtl": "5m"\n}\n',
    });

    await sync(project.root);

    expect(project.read(settingsFile)).toContain(
      '"subagentPromptCacheTtl": "1h"',
    );
  });

  test("turn the sandbox on, keeping what the project sets under it", async () => {
    function readSandbox(options: string, own?: object) {
      return readSynced("sandbox", options, own);
    }

    const allowedDomains = [...githubSites];

    expect(await readSandbox("")).toEqual({
      ...claudeSandbox,
      network: { allowedDomains },
    });

    const own = {
      enabled: false,
      excludedCommands: ["docker *", "gh *"],
      network: { allowLocalBinding: true },
    };

    expect(await readSandbox("", own)).toEqual({
      ...own,
      excludedCommands: [
        ...own.excludedCommands,
        ...claudeSandbox.excludedCommands.filter((entry) => entry !== "gh *"),
      ],
      network: { ...own.network, allowedDomains },
    });

    expect(await readSandbox("claudeSandbox: false", own)).toEqual(own);
    expect(await readSandbox("claudeSandbox: false")).toBeUndefined();
  });

  test("open local ports to the sandbox only on request, keeping what the project sets", async () => {
    const allowedDomains = [...githubSites];
    const network = { allowLocalBinding: true, allowedDomains };

    const closed = {
      network: { allowLocalBinding: false },
    };

    expect(await readSynced("sandbox", "claudeLocalPorts: true")).toEqual({
      ...claudeSandbox,
      network,
    });

    expect(
      await readSynced("sandbox", "claudeLocalPorts: true", closed),
    ).toEqual({
      ...claudeSandbox,
      network: { ...closed.network, allowedDomains },
    });

    expect(
      await readSynced(
        "sandbox",
        "claudeSandbox: false, claudeLocalPorts: true",
      ),
    ).toBeUndefined();
  });

  describe("open the sandbox to sites", () => {
    const docs = "@fixtures/docs";

    const own = {
      network: { allowedDomains: ["own.example", "github.com"] },
    };

    async function readSites(
      options: string,
      { hosts = ["docs.example", "*.docs.example:8443"], version = "1.0" } = {},
    ) {
      const sandbox = await readSynced(
        "sandbox",
        options,
        own,
        renderInstructionPackage(
          docs,
          {
            sites: {
              version,
              entries: [
                {
                  package: docs,
                  name: "docs",
                  hosts,
                },
              ],
            },
          },
          {},
        ),
      );

      return (sandbox as typeof own).network.allowedDomains;
    }

    const kept = own.network.allowedDomains;

    test("from metalbrain, listed packages and the project, keeping those set", async () => {
      expect(
        await readSites(
          `extensions: ["${docs}"], claudeSites: { hosts: ["api.example", "docs.example"] }`,
        ),
      ).toEqual([
        ...kept,
        "api.github.com",
        "docs.example",
        "*.docs.example:8443",
        "api.example",
      ]);
    });

    test("but those declined, all or by contributor", async () => {
      expect(
        await readSites(
          `extensions: ["${docs}"], claudeSites: { contributed: false, hosts: ["api.example"] }`,
        ),
      ).toEqual([...kept, "api.example"]);

      expect(
        await readSites(
          `extensions: { "${docs}": {}, "@auaust/metalbrain/github": { "agents.sites": false } }`,
        ),
      ).toEqual([...kept, "docs.example", "*.docs.example:8443"]);
    });

    test("from two packages naming an entry alike, each declined alone", async () => {
      const guides = "@fixtures/guides";

      async function readBoth(extensions: string) {
        const packages = map([docs, guides], (name) => {
          return renderInstructionPackage(
            name,
            {
              sites: {
                version: "1.0",
                entries: [
                  {
                    package: name,
                    name: "docs",
                    hosts: [`${name.slice("@fixtures/".length)}.example`],
                  },
                ],
              },
            },
            {},
          );
        });

        const sandbox = await readSynced(
          "sandbox",
          `extensions: ${extensions}`,
          own,
          Object.assign({}, ...packages) as Record<string, string>,
        );

        return (sandbox as typeof own).network.allowedDomains;
      }

      const all = [...kept, "api.github.com"];

      expect(await readBoth(`["${docs}", "${guides}"]`)).toEqual([
        ...all,
        "docs.example",
        "guides.example",
      ]);

      expect(
        await readBoth(
          `{ "${docs}": {}, "${guides}": { "agents.sites": { docs: false } } }`,
        ),
      ).toEqual([...all, "docs.example"]);
    });

    test("but those of a version not read", async () => {
      expect(
        await readSites(`extensions: ["${docs}"]`, { version: "9.0" }),
      ).toEqual([...kept, "api.github.com"]);
    });

    test.each([
      "https://docs.example",
      "docs.*.example",
      "*",
      "docs.example/path",
    ])("refusing %j, which would match nothing", async (host) => {
      await expect(
        readSites(`extensions: ["${docs}"]`, { hosts: [host] }),
      ).rejects.toThrow("Expected a host such as");

      await expect(
        readSites(`claudeSites: { hosts: ["${host}"] }`),
      ).rejects.toThrow("Expected a host such as");
    });
  });

  test("open pnpm's package store to the sandbox where pnpm installs, unless declined", async () => {
    const own = {
      filesystem: { allowWrite: ["~/.cache/own"] },
    };

    async function readWritable(options: string, isPnpm = true) {
      const sandbox = await readSynced(
        "sandbox",
        options,
        own,
        isPnpm ? { "pnpm-lock.yaml": "" } : {},
      );

      return (sandbox as typeof own).filesystem.allowWrite;
    }

    const kept = own.filesystem.allowWrite;

    expect(await readWritable("")).toEqual([
      ...kept,
      "~/Library/pnpm/store",
      "/private/tmp/pnpm-store-operation-locks-501",
    ]);

    expect(await readWritable("", false)).toEqual(kept);
    expect(await readWritable("claudePackageStore: false")).toEqual(kept);
    expect(await readWritable("claudeSandbox: false")).toEqual(kept);
  });

  test("run commands in Bash, keeping what the project sets in env", async () => {
    function readEnvironment(options: string, own?: object) {
      return readSynced("env", options, own);
    }

    const own = { CLAUDE_CODE_SHELL: "/bin/zsh", DEBUG: "1" };

    expect(await readEnvironment("")).toEqual({ CLAUDE_CODE_SHELL: "bash" });

    expect(await readEnvironment("", { DEBUG: "1" })).toEqual({
      DEBUG: "1",
      CLAUDE_CODE_SHELL: "bash",
    });

    expect(await readEnvironment("", own)).toEqual(own);
    expect(await readEnvironment("claudeBash: false")).toBeUndefined();
  });

  test("are created only when asked, unless declined", async () => {
    expect(
      await sync(createProject("claudeSettings: false").root, true),
    ).toEqual([]);

    const { root } = createProject();

    expect(await sync(root)).toEqual([]);

    expect(await sync(root, true)).toEqual([
      { file: settingsFile, status: "created" },
    ]);
  });
});
