import { describe, expect, test } from "vitest";

import { writeAgentFiles } from "#metalbrain/commands";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { loadOwnSource } from "#tests/helpers/loadOwnSource.ts";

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
      "metalbrain hook claude PreToolUse guardToolUse;",
    );

    expect(written).toContain('"subagentPromptCacheTtl": "5m"');

    expect(await sync(project.root)).toEqual([]);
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
