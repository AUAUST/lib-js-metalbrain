import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  renameSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import type { statfs } from "node:fs/promises";

import { beforeEach, describe, expect, test, vi } from "vitest";

import { mockCwd } from "#tests/doubles/mockCwd.ts";
import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { bindMetalbrain } from "#tests/helpers/bindMetalbrain.ts";
import { commitIn } from "#tests/helpers/commitIn.ts";
import { createCheckout } from "#tests/helpers/createCheckout.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { runDefinition } from "#tests/helpers/runDefinition.ts";
import { runGit } from "#tests/helpers/runGit.ts";

const volume = vi.hoisted(() => {
  return { free: Infinity };
});

vi.mock("node:fs/promises", async (importOriginal) => {
  const original = await importOriginal<{ statfs: typeof statfs }>();

  return {
    ...original,
    async statfs(path: string) {
      return {
        ...(await original.statfs(path)),
        bavail: volume.free,
        bsize: 1,
      };
    },
  };
});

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

  const output = await runScratch("create", parent, ...options);

  const [path = ""] = output.split("\n");

  return {
    project,
    parent,
    path,
    id: output.split(" ").at(-1) ?? "",
    output,
  };
}

async function previewStamp(id: string): Promise<string> {
  const preview = await runScratch("remove", id);

  return /--confirm (?<stamp>\S+)/v.exec(preview)?.groups?.stamp ?? "";
}

describe("metalbrain scratch", { timeout: binaryTimeout }, () => {
  beforeEach(() => {
    volume.free = 10_000_000_000;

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

  test("counts a copy's single entry as one", async () => {
    const { path, id } = await createCopy();

    for (const name of readdirSync(path)) {
      rmSync(join(path, name), { recursive: true });
    }

    writeFileSync(join(path, "file.txt"), "trial");

    expect(await runScratch("list")).toContain(", 1 entry");
    expect(await runScratch("remove", id)).toContain(", 1 entry,");
  });

  test("fills a copy with the files Git tracks or would track, as they are on disk", async () => {
    const source = createCheckout("AUAUST/source", {
      ".gitignore": ".env\nnode_modules\n",
      ".env": "secret",
      "node_modules/x/index.js": "",
      "src/deep/a.ts": "committed",
      "src/run.sh": "",
      "gone.ts": "",
    });

    const { root } = source;

    chmodSync(join(root, "src/run.sh"), 0o755);
    symlinkSync("src/deep", join(root, "link"));
    runGit(root, "add", "-A");
    commitIn(root, "files");

    writeFileSync(join(root, "src/deep/a.ts"), "changed");
    writeFileSync(join(root, "src/new é.ts"), "untracked");
    rmSync(join(root, "gone.ts"));
    mkdirSync(join(root, "nested"));
    runGit(join(root, "nested"), "init", "--quiet");

    const { path, id, output } = await createCopy("--from", root);

    expect(readdirSync(path).toSorted()).toEqual([".gitignore", "link", "src"]);

    expect(readdirSync(join(path, "src")).toSorted()).toEqual([
      "deep",
      "new é.ts",
      "run.sh",
    ]);

    expect(readFileSync(join(path, "src/deep/a.ts"), "utf-8")).toBe("changed");
    expect(readlinkSync(join(path, "link"))).toBe("src/deep");
    expect(statSync(join(path, "src/run.sh")).mode & 0o111).toBe(0o111);

    expect(output).toContain("nested repositories: nested/");

    writeFileSync(join(path, "src/deep/a.ts"), "trial");

    expect(source.read("src/deep/a.ts")).toBe("changed");
    expect(await runScratch("remove", id)).not.toContain("Unsaved");
  });

  test("leaves neither directory nor record when filling fails", async () => {
    const { parent, path } = await createCopy();

    const { root: plain } = createTemporaryProject({ "a.txt": "a" });

    const { root: unreadable } = createCheckout("AUAUST/unreadable", {
      "a.txt": "a",
      "b.txt": "b",
    });

    chmodSync(join(unreadable, "b.txt"), 0o000);

    for (const [source, reason] of [
      [plain, "not a git repository"],
      [unreadable, "EACCES"],
    ] as const) {
      await expect(
        runScratch("create", parent, "--from", source),
      ).rejects.toThrow(reason);
    }

    expect(readdirSync(parent).map((name) => join(parent, name))).toEqual([
      path,
    ]);

    expect((await runScratch("list")).match(/scratch-/g)).toHaveLength(1);
  });

  test("refuses a volume whose free space is below the floor", async () => {
    const { parent, project } = await createCopy();

    volume.free = 9_900_000_000;

    for (const options of [[], ["--from", project.root]]) {
      await expect(runScratch("create", parent, ...options)).rejects.toThrow(
        /9\.9 GB free, below the 10 GB/,
      );
    }

    expect(readdirSync(parent)).toHaveLength(1);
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
