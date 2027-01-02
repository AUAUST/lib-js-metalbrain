import { describe, expect, test } from "vitest";

import { listBuiltins } from "#bin/metalbrain/builtins.ts";
import { listDeclaredLogs } from "#bin/metalbrain/declaredLogs.ts";
import { createTestReporter } from "#tests/doubles/createTestReporter.ts";
import { mockCwd } from "#tests/doubles/mockCwd.ts";
import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { bindMetalbrain } from "#tests/helpers/bindMetalbrain.ts";
import { createOwnHosts } from "#tests/helpers/createOwnHosts.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { runDefinition } from "#tests/helpers/runDefinition.ts";
import { recordKinds } from "#tools/records/kinds/constants";
import { checkAgentFiles } from "#workflows/commands";
import { createConfigProvider } from "#workflows/commands/adapters/createConfigProvider.ts";
import { commandNames, ownPaths } from "#workflows/commands/constants";
import { loadFragmentRenderer } from "#workflows/commands/operations/loadFragmentRenderer.ts";
import { loadInstructionRegistry } from "#workflows/commands/operations/loadInstructionRegistry.ts";
import { listFiles } from "#workflows/hosting";

const findings = {
  kind: "observation",
  name: "finding",
  prefix: "FD",
  purpose: "What trials showed.",
  closing: { published: "its result is public" },
};

const claims = {
  kind: "work",
  name: "claim",
  prefix: "CL",
  purpose: "What others claim.",
  groupsApart: true,
  closing: { settled: "both sides agreed" },
};

function createProject(logs: readonly unknown[], files = {}) {
  const project = createTemporaryProject({
    "package.json": JSON.stringify({ type: "module", name: "project" }),
    ".config/metalbrain.mjs": `export default ${JSON.stringify({ preferred: ["claude"], logs })};`,
    ...files,
  });

  mockCwd(project.root);

  return project;
}

/**
 * The agent records rule as the project installs it.
 */
async function renderRecordsRule() {
  const provider = createConfigProvider({
    loadFallback: () => Promise.reject(new Error("No config")),
    getReporter: createTestReporter,
  });

  const source = await provider.load(undefined, { validated: false });

  const [registry, renderer] = await Promise.all([
    loadInstructionRegistry(source),
    loadFragmentRenderer(source),
  ]);

  const rule = registry.find(({ reference }) => {
    return reference.endsWith("rules/agent-records.md");
  });

  if (rule?.text === undefined) {
    throw new Error("No agent records rule");
  }

  return renderer.renderText(rule.text);
}

async function run(...args: string[]) {
  const { entries } = await runDefinition(bindMetalbrain(), ...args);

  return JSON.stringify(entries);
}

describe("a log the project declares", { timeout: binaryTimeout }, () => {
  test("takes entries, found by search and by ID, and closes them on its events alone", async () => {
    const project = createProject([findings]);

    await run("finding", "add", "slow start", "--observed", "it took 3 s");

    const file = ".ai/finding.yml";

    const [id = ""] = /FD-[\da-f]{6}/u.exec(project.read(file) ?? "") ?? [];

    expect(id).not.toBe("");

    await expect(run("search", "slow")).resolves.toContain(id);

    await expect(run("show", id)).resolves.toContain("it took 3 s");

    await expect(run("close", id)).rejects.toThrow("published");

    await run("close", id, "--event", "published");

    await expect(run("show", id)).resolves.not.toContain("it took 3 s");
  });

  test("is covered by the records' check", async () => {
    createProject([findings], {
      ".ai/finding.yml": "entries:\n  - id: FD-000001\n    unknown: text\n",
    });

    const provider = createConfigProvider({
      loadFallback: () => Promise.reject(new Error("No config")),
      getReporter: createTestReporter,
    });

    const project = await provider.load(undefined, { validated: false });

    const failures = await checkAgentFiles(project, {
      checks: ["records"],
      reports: [],
    });

    expect(String(failures[0]?.error)).toContain(".ai/finding.yml");
  });

  test("takes the backlog's commands for work, its categories included", async () => {
    const project = createProject([
      claims,
      {
        ...claims,
        name: "notice",
        prefix: "NT",
      },
    ]);

    for (const category of ["asked", "owed"]) {
      await run(
        "claim",
        "create",
        "--category",
        category,
        "--purpose",
        "Claims.",
      );
    }

    async function add(category: string, title: string) {
      const [id = ""] = (
        /CL-[\da-f]{6}/u.exec(
          await run("claim", "add", category, title, "--sites", "package.json"),
        ) ?? []
      );

      return id;
    }

    const first = await add("asked", "late refund");

    const second = await add("asked", "missing invoice");

    const third = await add("owed", "late refund again");

    expect(project.read(".ai/claim/asked.yml")).toContain(first);

    await expect(run("claim", "categories")).resolves.toContain("asked (2)");

    await run("claim", "update", first, "--why", "asked twice");

    await run("claim", "relate", first, second);

    await run(
      "claim",
      "wait",
      second,
      "--on",
      "user",
      "--questions",
      "Which invoice?",
    );

    await run("claim", "tap", first, "--note", "asked again");

    await expect(run("claim", "questions")).resolves.toContain(
      "Which invoice?",
    );

    const takeable = await run("claim", "list", "--takeable");

    expect(takeable).toContain(first);
    expect(takeable).not.toContain(`${second}:`);

    await expect(run("search", "refund")).resolves.toContain(first);

    await expect(run("show", first)).resolves.toContain("asked twice");

    await expect(run("backlog", "list")).resolves.not.toContain(first);

    await expect(run("notice", "list")).resolves.not.toContain(first);

    await expect(run("claim", "merge", third, first)).rejects.toThrow(
      "merge only within one group",
    );

    await run("claim", "unwait", second);

    await run("claim", "unrelate", first, second);

    await run("claim", "move", third, "--category", "asked");

    await run("claim", "merge", third, first);

    await expect(run("claim", "close", first)).rejects.toThrow("settled");

    await run("claim", "close", first, "--event", "settled");

    await run("close", second, "--event", "settled");

    expect(() => project.read(".ai/claim/asked.yml")).toThrow("ENOENT");
  });

  test("takes no name of a command, nor a place metalbrain keeps", async () => {
    const { commandHost } = createOwnHosts(createTestReporter);

    const logs = new Set<string>(recordKinds.map(({ name }) => name));

    const names = listBuiltins(commandHost)
      .flatMap(({ name, aliases = [] }) => {
        return [name, ...aliases];
      })
      .filter((name) => !logs.has(name));

    expect([...names, "help", "hook"].toSorted()).toEqual(commandNames);

    const files = await listFiles();

    const places = files
      .filter(({ name }) => name !== "records")
      .flatMap(({ globs }) => globs)
      .filter((glob) => glob.startsWith(".ai/"))
      .map((glob) => glob.replace(/\/$/u, ""));

    expect(ownPaths.map((path) => path.replace(/\/$/u, "")).toSorted()).toEqual(
      places.toSorted(),
    );
  });

  test("is refused when it names closing events but none", async () => {
    createProject([
      {
        ...findings,
        closing: {},
      },
    ]);

    const { commandHost } = createOwnHosts(createTestReporter);

    await expect(commandHost.loadRecordKinds()).rejects.toThrow(
      "at least one event",
    );
  });

  test.each([
    [{ ...findings, name: "planning" }, 'The name "planning"'],
    [{ ...claims, name: "reports" }, ".ai/reports"],
    [{ ...findings, name: "friction" }, 'The name "friction"'],
    [{ ...findings, prefix: "BL" }, "namespace BL is already the backlog"],
  ])(
    "is refused under what another log holds, help then listing none",
    async (log, fault) => {
      createProject([log]);

      const { commandHost } = createOwnHosts(createTestReporter);

      await expect(commandHost.loadRecordKinds()).rejects.toThrow(fault);

      await expect(listDeclaredLogs(commandHost)).resolves.toEqual([]);
    },
  );
});

describe("a log a listed package declares", { timeout: binaryTimeout }, () => {
  function createListing(
    entries: readonly unknown[],
    logs: readonly unknown[] = [],
    choice: unknown = {},
  ) {
    const directory = "node_modules/@acme/legal";

    const config = {
      preferred: ["claude"],
      logs,
      extensions: { "@acme/legal": choice },
    };

    return createProject([], {
      ".config/metalbrain.mjs": `export default ${JSON.stringify(config)};`,
      [`${directory}/package.json`]: JSON.stringify({
        name: "@acme/legal",
        version: "1.0.0",
        type: "module",
        exports: { "./agents": "./agents.js" },
      }),
      [`${directory}/agents.js`]: `export default ${JSON.stringify({
        logs: { version: "1.0", entries },
      })};`,
    });
  }

  test("works as one of the config's", async () => {
    const project = createListing([findings, claims]);

    await run("finding", "add", "slow start", "--observed", "it took 3 s");

    await run("claim", "create", "--category", "owed", "--purpose", "Owed.");

    await run("claim", "add", "owed", "the deposit");

    expect(project.read(".ai/finding.yml")).toContain("FD-");

    await expect(run("search", "deposit")).resolves.toContain("CL-");
  });

  test("works from the module the host locates, its package not built", async () => {
    const directory = "node_modules/@acme/source";

    const project = createProject([], {
      ".config/metalbrain.mjs": `export default {
        preferred: ["claude"],
        extensions: ["@acme/source"],
        host: {
          locateExport: (_name, path) => path === "agents"
            ? new URL("../${directory}/src/agents.js", import.meta.url).pathname
            : undefined,
        },
      };`,
      [`${directory}/package.json`]: JSON.stringify({
        name: "@acme/source",
        version: "1.0.0",
        type: "module",
        exports: { "./agents": "./dist/agents.js" },
      }),
      [`${directory}/src/agents.js`]: `export default ${JSON.stringify({
        logs: { version: "1.0", entries: [findings] },
      })};`,
    });

    await run("finding", "add", "slow start", "--observed", "it took 3 s");

    expect(project.read(".ai/finding.yml")).toContain("FD-");

    await expect(run("backlog", "list")).resolves.not.toContain("FD-");
  });

  test("has its line in the agent records rule, beside the config's", async () => {
    createListing([claims], [findings]);

    const rule = await renderRecordsRule();

    expect(rule).toContain(
      [
        "- **`finding`**: What trials showed. Closed on `published` (its result is public).",
        "- **`claim`**: What others claim. Categories: `pnpm metalbrain claim categories`. Closed on `settled` (both sides agreed).",
      ].join("\n"),
    );

    createProject([]);

    await expect(renderRecordsRule()).resolves.not.toContain("Logs declared");
  });

  test("is left out by the project's choice", async () => {
    createListing([findings, claims], [], {
      "agents.logs": { claim: false },
    });

    const { commandHost } = createOwnHosts(createTestReporter);

    const groups = await listDeclaredLogs(commandHost);

    expect(groups).toHaveLength(1);
  });

  test.each([
    [
      { ...findings, prefix: "FN" },
      'The name "finding" is already another log\'s, declared by @acme/legal',
    ],
    [
      { ...findings, name: "trial" },
      "namespace FD is already the finding kind's, declared by @acme/legal",
    ],
    [{ ...claims, name: "reports" }, "already in use, declared by @acme/legal"],
    [{ ...claims, prefix: "cl" }, "@acme/legal"],
  ])("is refused under its package's name", async (log, fault) => {
    createListing([log], [findings]);

    const { commandHost } = createOwnHosts(createTestReporter);

    await expect(commandHost.loadRecordKinds()).rejects.toThrow(fault);
  });

  test("is refused when it declares one name twice", async () => {
    createListing([findings, { ...findings, prefix: "FN" }]);

    const { commandHost } = createOwnHosts(createTestReporter);

    await expect(commandHost.loadRecordKinds()).rejects.toThrow("@acme/legal");
  });
});
