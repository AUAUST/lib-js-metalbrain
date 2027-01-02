import { describe, expect, test } from "vitest";

import { listDeclaredLogs } from "#bin/metalbrain/declaredLogs.ts";
import { createTestReporter } from "#tests/doubles/createTestReporter.ts";
import { mockCwd } from "#tests/doubles/mockCwd.ts";
import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { bindMetalbrain } from "#tests/helpers/bindMetalbrain.ts";
import { createOwnHosts } from "#tests/helpers/createOwnHosts.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { runDefinition } from "#tests/helpers/runDefinition.ts";
import { checkAgentFiles } from "#workflows/commands";
import { createConfigProvider } from "#workflows/commands/adapters/createConfigProvider.ts";

const findings = {
  kind: "observation",
  name: "finding",
  prefix: "FD",
  purpose: "What trials showed.",
  closing: { published: "its result is public" },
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

  test.each([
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
