import { afterEach, expect, test, vi } from "vitest";

import { resolveGithubToken } from "#tools/github/operations/resolveGithubToken.ts";

vi.mock("@auaust/extendo/executables", () => {
  return {
    createExecutable: () => {
      return () => Promise.resolve({ stdout: "from-cli\n" });
    },
  };
});

afterEach(() => {
  vi.unstubAllEnvs();
});

test.each([
  ["GH_TOKEN first", "first", "second", "first"],
  ["GITHUB_TOKEN when GH_TOKEN is empty", "", "second", "second"],
  ["gh's own when both are empty", "", "", "from-cli"],
])("takes %s", async (_name, gh, github, expected) => {
  vi.stubEnv("GH_TOKEN", gh);
  vi.stubEnv("GITHUB_TOKEN", github);

  await expect(resolveGithubToken()).resolves.toBe(expected);
});
