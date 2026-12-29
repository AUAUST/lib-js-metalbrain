import { expect, test } from "vitest";

import { guardResume } from "#harnesses/claude/checks/operations/guardResume.ts";
import { writeAgentRun } from "#runtimes/operations/writeAgentRun.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { loadOwnSource } from "#tests/helpers/loadOwnSource.ts";
import { createClaudeHost, type SourceProvider } from "#workflows/commands";

test("finds a subagent's run whichever directory the agent resuming it is in", async () => {
  const { root, resolve } = createTemporaryProject({
    ".config/metalbrain.mjs": 'export default { github: { repository: "acme/consumer", planning: true } };',
  });

  await writeAgentRun(resolve(".ai/stats"), {
    runtime: "claude",
    session: "session",
    agent: "a1",
    role: "consultant",
    ended: "2026-11-15T12:00:00.000Z",
    turns: 1,
    tools: {},
    models: [],
    startContext: 0,
    peakContext: 900_000,
  });

  const host = createClaudeHost(() => {
    return Promise.resolve({
      load: loadOwnSource,
    } as unknown as SourceProvider);
  });

  const verdict = await guardResume(
    host,
    {
      cwd: createTemporaryProject().root,
      session_id: "session",
      tool_input: { to: "a1" },
    },
    {
      root,
      time: 0,
    },
  );

  expect(verdict?.decision).toBe("deny");
});
