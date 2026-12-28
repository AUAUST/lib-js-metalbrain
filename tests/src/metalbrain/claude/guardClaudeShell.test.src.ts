import { expect, test, vi } from "vitest";

import { guardToolUse } from "#metalbrain/claude/checks/operations/guardToolUse.ts";
import { createTestReporter } from "#tests/doubles/createTestReporter.ts";
import { createOwnHosts } from "#tests/helpers/createOwnHosts.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import type { BinaryTrapFinder } from "#metalbrain/runtimes";

const { claudeHost } = createOwnHosts(createTestReporter);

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
    guard("git status ${=d}", {
      ...claudeHost,
      loadGuards: () => {
        return Promise.resolve({
          findGateBypass() {
            throw new ShellSyntaxError("invalid parameter name");
          },
        });
      },
    }),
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
    guard("pnpm skiff sail", {
      ...claudeHost,
      loadGuards: () => {
        return Promise.resolve({
          listBinaryTraps: () => {
            return [createSkiffTrap()];
          },
        });
      },
    }),
  ).resolves.toEqual({ decision: "deny", reason: "skiff needs a harbour" });
});

test("loads no trap for a git command holding no trap's word", async () => {
  const trap = createSkiffTrap();

  await guard(
    "FOO=1 git log; pnpm vitest --timeout=5 src/metalbrain/a.ts ~/.npm skiffs",
    {
      ...claudeHost,
      loadGuards: () => Promise.resolve({ listBinaryTraps: () => [trap] }),
    },
  );

  expect(trap.load).not.toHaveBeenCalled();
});
