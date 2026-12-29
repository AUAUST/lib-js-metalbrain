import { execFileSync } from "node:child_process";

/**
 * Runs `git` in `root` under the test identity, signing nothing whatever the
 * user's own Git configuration asks, returning its output.
 */
export function runGit(root: string, ...args: string[]): string {
  return execFileSync(
    "git",
    [
      "-c",
      "user.name=Test",
      "-c",
      "user.email=test@example.com",
      "-c",
      "commit.gpgSign=false",
      "-c",
      "tag.gpgSign=false",
      ...args,
    ],
    {
      cwd: root,
      encoding: "utf-8",
      stdio: "pipe",
    },
  );
}
