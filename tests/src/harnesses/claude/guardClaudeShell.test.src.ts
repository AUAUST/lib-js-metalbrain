import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { createClaudeChecks } from "#harnesses/claude/checks";
import { guardToolUse } from "#harnesses/claude/checks/operations/guardToolUse.ts";
import { createTestReporter } from "#tests/doubles/createTestReporter.ts";
import { createOwnHosts } from "#tests/helpers/createOwnHosts.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { loadOwnSource } from "#tests/helpers/loadOwnSource.ts";
import { loadHookConditions } from "#workflows/commands/operations/loadHookConditions.ts";
import type { BinaryTrapFinder } from "#runtimes";

const { claudeHost } = createOwnHosts(createTestReporter);

beforeEach(() => {
  vi.stubEnv("CLAUDE_CODE_SHELL", undefined);
  vi.stubEnv("SHELL", undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

function guard(command: string, host = claudeHost) {
  const { root } = createTemporaryProject({
    ".git/HEAD": "",
    ".config/metalbrain.mjs": "export default {};",
  });

  return guardToolUse(
    host,
    {
      cwd: root,
      tool_name: "Bash",
      tool_input: { command },
    },
    {
      root,
      time: 0,
    },
  );
}

test("lets through what only zsh expands where Bash runs commands", async () => {
  vi.stubEnv("SHELL", "/bin/bash");

  await expect(guard("[ a == b ]")).resolves.toBeUndefined();

  await expect(guard("[ a == b ]; kill -9 -1")).resolves.toMatchObject({
    decision: "deny",
  });
});

function createSkiffTrap() {
  const findTrap: BinaryTrapFinder = (name) => {
    return name === "skiff" ? "skiff needs a harbour" : undefined;
  };

  return { words: ["skiff"], load: vi.fn(() => Promise.resolve(findTrap)) };
}

test.each([
  ["npx", "npx prettier x.md", "pnpm exec <bin>"],
  ["npm", "cd x;npm run build", "pnpm <script>"],
  ["sed", "/usr/bin/sed -i 's/a/b/' x.md", "suffix"],
  ["timeout", "timeout 3 ls", "timeout"],
  ["kill", "kill -9 -1", "PID"],
  ["killall", "'killall' node", "every process"],
  ["pkill", "pkill foo", "every process"],
  ["metalbrain", 'pnpm metalbrain backlog search "$(date)"', "single quotes"],
  ["a word starting with =", "[ a == b ]", "command path"],
  ["a substitution starting with =", "echo `=ls`", "command path"],
  ["a case branch starting with =", "case x in x)=ls;; esac", "command path"],
])("denies the trap of %s", async (_case, command, fix) => {
  await expect(guard(command)).resolves.toEqual({
    decision: "deny",
    reason: expect.stringContaining(fix),
  });
});

test.each([
  "npx prettier ${=d}",
  "sed -n 1p ${(f)x}",
  'kill 12 "',
  "gh issue view 1 ${=d}",
  "for f in ${=d}; do git commit --no-verify -m $f; done",
])("denies %s, which it cannot read", async (command) => {
  await expect(guard(command)).resolves.toEqual({
    decision: "deny",
    reason: expect.stringMatching(
      /^the command is not valid shell: .*rewrite it in POSIX sh/v,
    ),
  });
});

test("denies a git command its host's own copy of the parser cannot read", async () => {
  class ShellSyntaxError extends SyntaxError {
    override readonly name = "ShellSyntaxError";
  }

  await expect(
    guard(
      "git status ${=d}",
      createOwnHosts(createTestReporter, {
        findGateBypass() {
          throw new ShellSyntaxError("invalid parameter name");
        },
      }).claudeHost,
    ),
  ).resolves.toEqual({
    decision: "deny",
    reason: expect.stringContaining("invalid parameter name"),
  });
});

test("lets run an unreadable command holding nothing it checks", async () => {
  await expect(guard("echo ${=d}")).resolves.toBeUndefined();
});

test("denies a trap its host states for its own program", async () => {
  await expect(
    guard(
      "pnpm skiff sail",
      createOwnHosts(createTestReporter, {
        listBinaryTraps: () => {
          return [createSkiffTrap()];
        },
      }).claudeHost,
    ),
  ).resolves.toEqual({ decision: "deny", reason: "skiff needs a harbour" });
});

test("denies its own trap when one its host states fails", async () => {
  const trap = {
    words: ["skiff"],
    load: () => {
      return Promise.resolve(() => {
        throw new Error("skiff sank");
      });
    },
  };

  await expect(
    guard(
      "pnpm skiff sail; npx prettier x.md",
      createOwnHosts(createTestReporter, {
        listBinaryTraps: () => {
          return [trap];
        },
      }).claudeHost,
    ),
  ).resolves.toEqual({
    decision: "deny",
    reason: expect.stringMatching(
      /pnpm exec <bin>.*\n.*`shellTraps` \(core\): skiff sank/v,
    ),
  });
});

test("loads no trap for a git command holding no trap's word", async () => {
  const trap = createSkiffTrap();

  await guard(
    "FOO=1 git log; pnpm vitest --timeout=5 src/metalbrain/a.ts ~/.npm skiffs",
    createOwnHosts(createTestReporter, {
      listBinaryTraps: () => {
        return [trap];
      },
    }).claudeHost,
  );

  expect(trap.load).not.toHaveBeenCalled();
});

test("tells what recording the call failed on beside a notice", async () => {
  const { root } = createTemporaryProject({ ".git/HEAD": "" });

  const verdict = await guardToolUse(
    {
      ...claudeHost,
      loadAnswers: () => {
        return Promise.resolve([
          {
            event: "command",
            name: "caps",
            owner: "tool",
            load: () => {
              return Promise.resolve(() => {
                return { decision: "context", context: "too long" } as const;
              });
            },
          },
        ]);
      },
      stampChanges: () => Promise.reject(new Error("git is gone")),
    },
    {
      session_id: "session",
      agent_id: "agent",
      transcript_path: `${root}/session.jsonl`,
      tool_use_id: "toolu_1",
      cwd: root,
      tool_name: "Bash",
      tool_input: { command: "ls" },
    },
    {
      root,
      time: 0,
    },
  );

  expect(verdict).toEqual({
    decision: "context",
    context: expect.stringMatching(
      /^too long\n.*`shellChanges` \(core\): git is gone/v,
    ),
    notify: true,
  });
});

test("loads no answer for a command the conditions leave to none", async () => {
  const source = await loadOwnSource(
    createTemporaryProject({
      ".config/metalbrain.mjs": "export default {};",
    }).root,
  );

  const { answers } = await loadHookConditions(source);

  const loadAnswers = vi.fn(() => claudeHost.loadAnswers());

  const checks = createClaudeChecks(
    {
      ...claudeHost,
      loadAnswers,
    },
    {
      answers: {
        ...answers,
        command: {
          ...answers.command,
          another: { words: ["skiff"] },
        },
      },
    },
  );

  function run(command: string) {
    return checks.guardToolUse(
      {
        cwd: "/",
        tool_name: "Bash",
        tool_input: { command },
      },
      {
        root: "/",
        time: 0,
      },
    );
  }

  await run("ls src");

  expect(loadAnswers).not.toHaveBeenCalled();

  await expect(run("npm install")).resolves.toMatchObject({ decision: "deny" });
});
