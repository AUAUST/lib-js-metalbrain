import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { createClaudeChecks } from "#harnesses/claude/checks";
import { createTestReporter } from "#tests/doubles/createTestReporter.ts";
import { createOwnHosts } from "#tests/helpers/createOwnHosts.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";

const { claudeHost } = createOwnHosts(createTestReporter);

beforeEach(() => {
  vi.stubEnv("CLAUDE_CONFIG_DIR", createTemporaryProject({}).root);
  vi.stubEnv("CLAUDE_PROJECT_DIR", undefined);
  vi.stubEnv("SHELL", "/bin/bash");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

const excluding = { enabled: true, excludedCommands: ["git commit *", "gh *"] };

function guard(
  command: string,
  {
    sandbox = excluding,
    local = {},
    signs = true,
    bypass,
  }: {
    sandbox?: object;
    local?: object;
    signs?: boolean;
    bypass?: boolean;
  } = {},
) {
  const { root } = createTemporaryProject({
    ".git/HEAD": "",
    ".config/metalbrain.mjs": "export default {};",
    ".claude/settings.json": JSON.stringify({ sandbox }),
    ".claude/settings.local.json": JSON.stringify({ sandbox: local }),
  });

  return createClaudeChecks(
    {
      ...claudeHost,
      signsCommits: () => Promise.resolve(signs),
    },
    {
      answers: {},
    },
  ).guardToolUse(
    {
      cwd: root,
      tool_name: "Bash",
      tool_input: { command, dangerouslyDisableSandbox: bypass },
    },
    {
      root,
      time: 0,
    },
  );
}

test.each([
  ["git commit -m x 2>&1 | tail -5", "`tail`"],
  ["git add commit.ts && git commit -m x", "`git`"],
  ["cd sub; git commit -m x", "`cd`"],
  ["git commit -m x > c.log 2>&1", "redirection"],
  ["git commit -F - <<'E'\nx\nE", "redirection"],
  ["A=1 git commit -m x", "assignment"],
  ['git commit -m "$(cat c)"', "-F <file>"],
  ["git commit -m 'the `x` flag'", "-F <file>"],
  ["git commit -m 'the {x} flag'", "-F <file>"],
  ["(git commit -m x)", "subshell"],
  ["git -C ../other commit -m x", "git -C <checkout> commit"],
])("refuses %j, which the sandbox holds", async (command, cause) => {
  await expect(guard(command)).resolves.toEqual({
    decision: "deny",
    reason: expect.stringContaining(cause),
  });
});

test.each([
  "git commit -m x",
  "git commit -m x 2>&1",
  'git commit -m "$HOME ${HOME}" -- src/*.ts',
  "git commit -m 'one | two > three; if (four) & <five>\n# six'",
  "# why\ngit commit \\\n  -m x",
  "git commit -m x && git commit -m y; gh pr list",
  "time git commit -m x",
])("lets %j sign", async (command) => {
  await expect(guard(command)).resolves.toBeUndefined();
});

test.each([
  [
    "the sandbox is off",
    {
      sandbox: { ...excluding, enabled: false },
    },
  ],
  [
    "the user's own settings turn it off",
    {
      local: { enabled: false },
    },
  ],
  [
    "no commit is excluded",
    {
      sandbox: { enabled: true },
    },
  ],
  [
    "the whole chain is excluded",
    {
      local: { excludedCommands: ["tail:*"] },
    },
  ],
  [
    "the keys are open",
    {
      local: {
        filesystem: { allowWrite: ["~/.gnupg"] },
      },
    },
  ],
  [
    "the call leaves the sandbox",
    {
      bypass: true,
    },
  ],
  [
    "the checkout signs nothing",
    {
      signs: false,
    },
  ],
])("lets a piped commit run where %s", async (_case, options) => {
  await expect(
    guard("git commit -m x | tail", options),
  ).resolves.toBeUndefined();
});

test.each([
  "git commit --no-gpg-sign -m x | tail",
  "git -c commit.gpgsign=false commit -m x",
  "git commit --dry-run | tail",
  'cd "$D" && git commit -m x',
  "git log --grep commit | tail",
])("lets %j run, which signs nothing it knows of", async (command) => {
  await expect(guard(command)).resolves.toBeUndefined();
});

test("asks the checkout a commit names whether it signs", async () => {
  const signsCommits = vi.fn(() => Promise.resolve(false));

  const { root } = createTemporaryProject({
    ".config/metalbrain.mjs": "export default {};",
    ".claude/settings.json": JSON.stringify({ sandbox: excluding }),
  });

  await createClaudeChecks({ ...claudeHost, signsCommits }).guardToolUse(
    {
      cwd: root,
      tool_name: "Bash",
      tool_input: { command: "cd /one; git -C two commit -m x" },
    },
    {
      root,
      time: 0,
    },
  );

  expect(signsCommits).toHaveBeenCalledExactlyOnceWith("/one/two");
});
