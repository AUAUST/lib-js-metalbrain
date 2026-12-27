import { rmSync } from "node:fs";

import { expect, test, vi } from "vitest";

import { createClaudeChecks } from "#metalbrain/claude/checks";
import { logToolCall, parseToolPayload } from "#metalbrain/claude/hooks";
import { createTestReporter } from "#tests/doubles/createTestReporter.ts";
import { commitProject } from "#tests/helpers/commitProject.ts";
import { createOwnHosts } from "#tests/helpers/createOwnHosts.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import type { HookGuards } from "#metalbrain/claude/ports";

const { claudeHost } = createOwnHosts(createTestReporter);

function createGatedCheckout() {
  const project = createTemporaryProject({
    ".gitignore": ".ai/stats/\n",
    ".config/metalbrain.mjs": "export default {};",
    "src/a.ts": "a\n",
    "src/b.ts": "b\n",
  });

  const { commit } = commitProject(project);

  const checkStop = vi.fn<NonNullable<HookGuards["checkStop"]>>(() => {
    return "failing";
  });

  const checks = createClaudeChecks({
    ...claudeHost,
    loadGuards: () => Promise.resolve({ checkStop }),
  });

  const context = { root: project.root, time: 0 };

  function createAgent(agent: string) {
    const identity = {
      session_id: "session",
      transcript_path: project.resolve("session.jsonl"),
      agent_id: agent,
      agent_type: "worker",
      cwd: project.root,
    };

    let calls = 0;

    async function openShell(input: object = {}) {
      calls += 1;

      const payload = {
        ...identity,
        tool_name: "Bash",
        tool_use_id: `toolu_${calls}`,
        tool_input: { command: "true", ...input },
      };

      await checks.guardToolUse(payload, context);

      return (response: object = {}) => {
        return checks.settleShellCall(
          { ...payload, tool_response: response },
          context,
        );
      };
    }

    return {
      openShell,
      async shell(change: () => void) {
        const settle = await openShell();

        change();

        await settle();
      },
      async edit(path: string, content: string) {
        project.write(path, content);

        await logToolCall(
          parseToolPayload({
            ...identity,
            tool_name: "Write",
            tool_use_id: "toolu_edit",
            tool_input: { file_path: project.resolve(path) },
          }),
          context,
        );
      },
      stop: () => checks.gateStop(identity, context),
    };
  }

  return {
    project,
    commit,
    createAgent,
    listGated: () => {
      return checkStop.mock.lastCall?.[1].files.toSorted();
    },
  };
}

test("a run that changed nothing stops over another's failing files", async () => {
  const { project, createAgent, listGated } = createGatedCheckout();

  project.write("src/a.ts", "changed before the run\n");

  const idle = createAgent("idle");
  const other = createAgent("other");

  await idle.shell(() => {});

  await other.shell(() => project.write("src/b.ts", "other\n"));

  expect(await idle.stop()).toBeUndefined();
  expect(listGated()).toBeUndefined();
});

test("a run is refused over the files it changed alone", async () => {
  const { project, createAgent, listGated } = createGatedCheckout();

  project.write("src/dirty.ts", "before\n");

  const agent = createAgent("agent");
  const other = createAgent("other");

  await other.edit("src/other.ts", "other\n");

  await agent.shell(() => {
    project.write("src/dirty.ts", "after\n");
    project.write("src/new file.ts", "new\n");
    rmSync(project.resolve("src/b.ts"));
  });

  await agent.edit("src/a.ts", "edited\n");

  expect(await agent.stop()).toEqual({ decision: "deny", reason: "failing" });

  expect(listGated()).toEqual(
    ["src/a.ts", "src/b.ts", "src/dirty.ts", "src/new file.ts"].map(
      project.resolve,
    ),
  );
});

test("a run that changed only records and reports, or committed its files, stops", async () => {
  const { project, commit, createAgent, listGated } = createGatedCheckout();

  const agent = createAgent("agent");

  await agent.shell(() => {
    project.write("src/a.ts", "committed\n");

    commit("change");
  });

  await agent.shell(() => {
    project.write(".ai/friction.yml", "entries: []\n");
    project.write(".ai/backlog/gate.yml", "entries: []\n");
    project.write(".ai/reports/agent.md", "Report\n");
  });

  expect(await agent.stop()).toBeUndefined();
  expect(listGated()).toBeUndefined();
});

test("a shell call no PostToolUse settled counts until the run's next one", async () => {
  const { project, createAgent, listGated } = createGatedCheckout();

  const agent = createAgent("agent");

  await agent.openShell();

  project.write("src/a.ts", "failed command\n");

  await agent.shell(() => {});

  project.write("src/b.ts", "someone else\n");

  await agent.stop();

  expect(listGated()).toEqual([project.resolve("src/a.ts")]);
});

test.each([
  ["asked for", { run_in_background: true }, {}],
  ["moved there", {}, { backgroundTaskId: "task" }],
])(
  "a background command, %s, counts until the run stops",
  async (_, input, response) => {
    const { project, createAgent, listGated } = createGatedCheckout();

    const agent = createAgent("agent");

    const settle = await agent.openShell(input);

    await settle(response);

    await agent.shell(() => {});

    project.write("src/a.ts", "written late\n");

    await agent.stop();

    expect(listGated()).toEqual([project.resolve("src/a.ts")]);
  },
);
