import { spawnSync } from "node:child_process";
import {
  globSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, onTestFinished, test } from "vitest";

import { record } from "@auaust/toolkit/object";
import { toKebabCase } from "@auaust/toolkit/string";

import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { runGit } from "#tests/helpers/runGit.ts";

const root = fileURLToPath(new URL("../../../", import.meta.url));

/**
 * The commit to compare with, as in
 * `INSTALLED_SINCE=main pnpm engrenage vitest installedInstructions`.
 */
const since = process.env.INSTALLED_SINCE;

function checkOut(commit: string): string {
  const directory = mkdtempSync(join(tmpdir(), "metalbrain-since-"));

  onTestFinished(() => {
    rmSync(directory, { recursive: true });
  });

  const archive = join(directory, "package.tar");
  const checkout = join(directory, "package");

  mkdirSync(checkout);
  runGit(root, "archive", `--output=${archive}`, commit);
  spawnSync("tar", ["-xf", archive, "-C", checkout]);
  symlinkSync(join(root, "node_modules"), join(checkout, "node_modules"));

  return checkout;
}

function listBlocks(metalbrain: string, kind: string) {
  return globSync(
    [`data/metalbrain/${kind}/*.md`, `src/**/definitions/${kind}/*.md`],
    { cwd: metalbrain },
  )
    .map((file) => `${toKebabCase(basename(file, ".md"))}.md`)
    .toSorted()
    .map((name) => {
      return {
        name,
        block: `<!-- @reference @auaust/metalbrain/${kind}/${name} -->\n<!-- @end -->\n`,
      };
    });
}

function install(
  metalbrain: string,
  planning: boolean,
): Readonly<Record<string, string>> {
  const sections = listBlocks(root, "sections").map(({ block }) => block);

  const project = createTemporaryProject({
    "CLAUDE.md": "@AGENTS.md\n",
    "AGENTS.md": `# Agents\n\n${sections.join("\n")}`,
    ".config/metalbrain.mjs": `export default { preferred: ["claude"], compass: "Test.", codeFiles: ["src/**/*.ts"], github: { planning: ${planning}, repository: "acme/site" } };`,
    ...record(
      listBlocks(root, "rules").map(({ name, block }) => {
        return [`.claude/rules/${name}`, block];
      }),
    ),
    ...record(
      globSync(".claude/agents/*.md", { cwd: root }).map((file) => {
        const installed = readFileSync(join(root, file), "utf-8");
        const [marker = ""] = /<!-- @reference .* -->/u.exec(installed) ?? [];

        return [file, `${marker}\n<!-- @end -->\n`];
      }),
    ),
    ...record(
      listBlocks(root, "skills").map(({ name, block }) => {
        return [`.claude/skills/${basename(name, ".md")}/SKILL.md`, block];
      }),
    ),
  });

  runGit(project.root, "init", "--quiet");
  mkdirSync(project.resolve("node_modules/@auaust"), { recursive: true });
  symlinkSync(metalbrain, project.resolve("node_modules/@auaust/metalbrain"));

  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [join(metalbrain, "bin/metalbrain/executable.ts"), "sync"],
    { cwd: project.root, encoding: "utf-8" },
  );

  expect(status, stdout + stderr).toBe(0);

  return record(
    globSync(["AGENTS.md", ".claude/**/*.*"], { cwd: project.root })
      .toSorted()
      .map((file) => {
        return [file, project.read(file)];
      }),
  );
}

test.skipIf(since === undefined).each([true, false])(
  "a project installs what it did at the commit compared with, planning: %s",
  { timeout: binaryTimeout * 4 },
  (planning) => {
    const before = install(checkOut(since ?? "HEAD"), planning);

    expect(Object.keys(before).length).toBeGreaterThan(60);
    expect(install(root, planning)).toEqual(before);
  },
);
