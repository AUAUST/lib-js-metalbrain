import { expect, test } from "vitest";

import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { createInstructionProject } from "#tests/helpers/createInstructionProject.ts";
import { runExecutable } from "#tests/helpers/runExecutable.ts";

const body = "---\ntitle: Guide\ndescription: Guides.\n---\n\nFollow it.\n";

function createProject(entry: object) {
  return createInstructionProject({
    instructions: [
      {
        kind: "skill",
        name: "guide",
        ...entry,
      },
    ],
    bodies: {
      "skills/guide": body,
    },
    files: {
      ".git/HEAD": "",
      ".config/metalbrain.mjs": `export default {
  preferred: ["claude"],
  extensions: ["@fixtures/instructions"],
  citations: { lasting: ["a.md", "a.md"] },
  host: { formatt: () => "" },
};
`,
    },
  });
}

function runHook(cwd: string) {
  return runExecutable(
    cwd,
    ["metalbrain", "hook", "claude", "PostToolUse", "limitOutput"],
    {
      cwd,
      tool_name: "Bash",
      tool_response: { stdout: "Short" },
    },
  );
}

function countIn(output: string, text: string): number {
  return output.split(text).length - 1;
}

test(
  "a field no instruction takes, a repeated item and an unknown host function are named once by sync and agents check, by no other command or hook",
  { timeout: binaryTimeout },
  () => {
    const { root } = createProject({ flavor: "sweet" });

    for (const args of [["sync"], ["sync", "--check"], ["agents", "check"]]) {
      const { output } = runExecutable(root, ["metalbrain", ...args]);

      expect(countIn(output, "`flavor`"), output).toBe(1);
      expect(countIn(output, "citations.lasting"), output).toBe(1);
      expect(countIn(output, "host.formatt"), output).toBe(1);
    }

    for (const { status, output } of [
      runExecutable(root, ["metalbrain", "agents", "hints", "--all"]),
      runHook(root),
    ]) {
      expect(status, output).toBe(0);
      expect(output).not.toContain("`flavor`");
      expect(output).not.toContain("citations.lasting");
      expect(output).not.toContain("host.formatt");
    }
  },
);

test(
  "a refused instruction is named by any command and hook",
  { timeout: binaryTimeout },
  () => {
    const { root } = createProject({ category: 1 });

    const command = runExecutable(root, ["metalbrain", "backlog", "list"]);

    expect(command.status, command.output).toBe(1);
    expect(command.output).toContain("@fixtures/instructions");
    expect(command.output).toContain("`category`");

    const hook = runHook(root);

    expect(hook.status, hook.stderr).toBe(0);
    expect(hook.stdout).toContain("systemMessage");
    expect(hook.stdout).toContain("`category`");
  },
);
