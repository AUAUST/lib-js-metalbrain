import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  renameSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

import { beforeEach, describe, expect, test, vi } from "vitest";

import { mockCwd } from "#tests/doubles/mockCwd.ts";
import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { bindMetalbrain } from "#tests/helpers/bindMetalbrain.ts";
import { commitIn } from "#tests/helpers/commitIn.ts";
import { createCheckout } from "#tests/helpers/createCheckout.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { runDefinition } from "#tests/helpers/runDefinition.ts";
import { runGit } from "#tests/helpers/runGit.ts";

async function runScratch(...args: string[]): Promise<string> {
  const {
    messages,
  } = await runDefinition(bindMetalbrain(), "scratch", ...args);

  return messages.map(({ text }) => text).join("\n");
}

async function createCopy(...options: string[]) {
  const project = createCheckout("AUAUST/project", {
    "package.json": JSON.stringify({ type: "module", name: "project" }),
    ".config/metalbrain.mjs": 'export default { preferred: ["claude"] };',
    ".gitignore": ".ai/stats\n",
  });

  runGit(project.root, "add", "-A");

  commitIn(project.root, "files");

  mockCwd(project.root);

  const { root: parent } = createTemporaryProject();

  const [
    path = "",
    ,
    last = "",
  ] = (await runScratch("create", parent, ...options)).split("\n");

  return {
    project,
    parent,
    path,
    id: last.split(" ").at(-1) ?? "",
  };
}

async function previewStamp(id: string): Promise<string> {
  const preview = await runScratch("remove", id);

  return /--confirm (?<stamp>\S+)/v.exec(preview)?.groups?.stamp ?? "";
}

describe("metalbrain scratch", { timeout: binaryTimeout }, () => {
  beforeEach(() => {
    vi.stubEnv("CLAUDE_CODE_SESSION_ID", "mine");

    for (const name of ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"]) {
      vi.stubEnv(name, undefined);
    }

    return () => {
      vi.unstubAllEnvs();
    };
  });

  test("removes a copy its session created, only once its preview is confirmed", async () => {
    const {
      parent,
      path,
      id,
    } = await createCopy("--outside", "needs a volume");

    const outside = createTemporaryProject({ "kept.txt": "kept" });

    writeFileSync(join(path, "file.txt"), "trial");
    symlinkSync(outside.root, join(path, "link"));

    const listed = await runScratch("list");

    expect(listed).toContain(path);
    expect(listed).toContain("needs a volume");
    expect(listed).not.toContain(id);

    const stamp = await previewStamp(id);

    expect(existsSync(path)).toBe(true);

    await runScratch("remove", id, "--confirm", stamp);

    expect(readdirSync(parent)).toEqual([]);
    expect(outside.read("kept.txt")).toBe("kept");
    expect(await runScratch("list")).toBe("No scratch copy recorded");
  });

  test("refuses a copy of another session, and one no record holds", async () => {
    const { path, id } = await createCopy();

    await expect(runScratch("remove", path)).rejects.toThrow("No scratch copy");

    vi.stubEnv("CLAUDE_CODE_SESSION_ID", "other");

    await expect(runScratch("remove", id)).rejects.toThrow("No scratch copy");

    vi.stubEnv("CLAUDE_CODE_SESSION_ID", undefined);

    await expect(runScratch("remove", id)).rejects.toThrow(
      "Only the agent session",
    );

    expect(existsSync(path)).toBe(true);
  });

  test("refuses another directory or a symbolic link in the copy's place", async () => {
    const { path, id } = await createCopy();

    const stamp = await previewStamp(id);

    renameSync(path, `${path}-moved`);
    mkdirSync(path);

    await expect(runScratch("remove", id, "--confirm", stamp)).rejects.toThrow(
      "another directory took its place",
    );

    renameSync(path, `${path}-other`);
    symlinkSync(`${path}-moved`, path);

    await expect(runScratch("remove", id, "--confirm", stamp)).rejects.toThrow(
      "through a symbolic link",
    );

    expect(existsSync(`${path}-moved`)).toBe(true);
  });

  test("keeps uncommitted files and commits found nowhere else until their loss is accepted", async () => {
    const { project, path, id } = await createCopy();

    const clone = join(path, "clone");
    const bare = join(path, "bare");

    cpSync(project.root, clone, { recursive: true });

    expect(await runScratch("remove", id)).not.toContain("Unsaved");

    const stale = await previewStamp(id);

    writeFileSync(join(clone, "new.txt"), "new");
    commitIn(clone, "only here");
    runGit(path, "clone", "--quiet", "--bare", clone, bare);

    const commit = runGit(clone, "rev-parse", "HEAD").trim();

    await expect(runScratch("remove", id, "--confirm", stale)).rejects.toThrow(
      "confirms no preview",
    );

    const preview = await runScratch("remove", id);

    expect(preview).toContain(join(clone, "new.txt"));
    expect(preview).toContain(commit);

    const stamp = await previewStamp(id);

    await expect(runScratch("remove", id, "--confirm", stamp)).rejects.toThrow(
      "--discard-unsaved",
    );

    expect(existsSync(join(clone, "new.txt"))).toBe(true);

    await runScratch("remove", id, "--confirm", stamp, "--discard-unsaved");

    expect(existsSync(path)).toBe(false);
  });

  test("names a detached worktree's commits, and unregisters it with the copy", async () => {
    const { project, path, id } = await createCopy();

    const worktree = join(path, "worktree");

    runGit(project.root, "worktree", "add", "--quiet", "--detach", worktree);
    commitIn(worktree, "detached");

    expect(await runScratch("remove", id)).toContain(
      runGit(worktree, "rev-parse", "HEAD").trim(),
    );

    await runScratch(
      "remove",
      id,
      "--confirm",
      await previewStamp(id),
      "--discard-unsaved",
    );

    expect(runGit(project.root, "worktree", "list")).not.toContain(worktree);
    expect(existsSync(project.root)).toBe(true);
  });

  test("refuses a copy holding the repository of a worktree outside it", async () => {
    const { project, path, id } = await createCopy();

    const clone = join(path, "clone");
    const worktree = join(createTemporaryProject().root, "worktree");

    cpSync(project.root, clone, { recursive: true });
    runGit(clone, "worktree", "add", "--quiet", "--detach", worktree);

    await expect(runScratch("remove", id)).rejects.toThrow(
      `holds the repository of ${worktree}`,
    );
  });

  test("refuses to judge unsaved work while git is pointed elsewhere", async () => {
    const { project, id } = await createCopy();

    vi.stubEnv("GIT_DIR", join(project.root, ".git"));

    await expect(runScratch("remove", id)).rejects.toThrow("GIT_DIR");
  });

  test("creates nothing in a missing or empty parent, or outside a session", async () => {
    const { parent } = await createCopy();

    await expect(runScratch("create", "")).rejects.toThrow("empty");

    await expect(runScratch("create", join(parent, "no"))).rejects.toThrow(
      "ENOENT",
    );

    vi.stubEnv("CLAUDE_CODE_SESSION_ID", undefined);

    await expect(runScratch("create", parent)).rejects.toThrow(
      "Only an agent session",
    );

    expect(readdirSync(parent)).toHaveLength(1);
  });
});
