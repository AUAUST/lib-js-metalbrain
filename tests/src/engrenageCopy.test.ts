import { execFile } from "node:child_process";
import { globSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { expect, test } from "vitest";

import contributions from "@auaust/engrenage/agents";
import engrenage from "@auaust/engrenage/package.json" with { type: "json" };
import { instructionDirectories } from "@auaust/metalbrain/instructions/constants";
import { entries, keys } from "@auaust/toolkit/object";

import { binaryTimeout } from "#tests/helpers/binaryTimeout.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { getExecutable } from "#tests/helpers/getExecutable.ts";
import { linkPackage } from "#tests/helpers/linkPackage.ts";

import manifest from "#package.json" with { type: "json" };

const run = promisify(execFile);

const packageRoot = fileURLToPath(new URL("../../", import.meta.url));
const engrenageRoot = join(packageRoot, "node_modules", engrenage.name);

const copyCode = "./future/metalbrain/";
const copyTexts = "./metalbrain/";

const ownReferences = `${manifest.name}/`;
const copyReferences = `${engrenage.name}/metalbrain/`;

/**
 * What the copy exports and the package only ships.
 */
const unexported = new Set(["models.json", "thoroughness.json"]);

/**
 * The texts engrenage registers as its own, beside the copy's.
 */
const engrenageTexts = contributions.instructions.map(({ kind, name }) => {
  return `${instructionDirectories[kind]}/${name}`;
});

function readText(file: string): string {
  return readFileSync(file, "utf-8").replaceAll(copyReferences, () => {
    return ownReferences;
  });
}

/**
 * What a package at `root` exports at `path`, by its path there: the content of
 * each text a pattern matches, or nothing for a single module.
 */
function readExport(
  root: string,
  path: string,
  target: string,
): [string, string][] {
  if (!path.includes("*")) {
    return [[path, ""]];
  }

  const [directory = "", extension = ""] = target.split("*");

  return globSync(`${directory}**/*${extension}`, { cwd: root }).map((file) => {
    const name = relative(directory, file).slice(0, -extension.length);

    return [path.replace("*", () => name), readText(join(root, file))];
  });
}

function readOwnExports(): Map<string, string> {
  return new Map(
    entries(manifest.exports)
      .filter(([path]) => {
        return path !== "." && path !== "./package.json";
      })
      .flatMap(([path, target]) => {
        return readExport(packageRoot, path.slice("./".length), target);
      }),
  );
}

function readCopyExports(): Map<string, string> {
  const exported = entries(engrenage.exports).flatMap(([path, target]) => {
    if (path.startsWith(copyCode)) {
      return readExport(engrenageRoot, path.slice(copyCode.length), target);
    }

    return target.startsWith("./data/metalbrain/")
      ? readExport(engrenageRoot, path.slice(copyTexts.length), target)
      : [];
  });

  return new Map(
    exported.filter(([path]) => {
      return !(
        unexported.has(path) ||
        engrenageTexts.some((text) => {
          return path === `${text}.md` || path.startsWith(`${text}/`);
        })
      );
    }),
  );
}

function listDifferences(
  own: ReadonlyMap<string, string>,
  copy: ReadonlyMap<string, string>,
): string[] {
  return [...new Set([...own.keys(), ...copy.keys()])]
    .filter((path) => own.get(path) !== copy.get(path))
    .map((path) => {
      if (!copy.has(path)) {
        return `${path}: only in ${manifest.name}`;
      }

      return own.has(path)
        ? `${path}: contents differ`
        : `${path}: only in ${engrenage.name}`;
    });
}

function listTexts(directory: string): string[] {
  return readdirSync(join(packageRoot, "data/metalbrain", directory)).filter(
    (file) => file.endsWith(".md"),
  );
}

/**
 * The agent files a program writes in a project using every section, rule and
 * skill the package ships, its references naming them after `prefix`.
 */
async function writeProject(
  [program, ...args]: readonly [string, ...string[]],
  name: typeof manifest.name,
  prefix: string,
): Promise<Map<string, string>> {
  function renderReference(text: string): string {
    return `<!-- @reference ${prefix}${text} -->\n<!-- @end -->\n`;
  }

  const project = createTemporaryProject({
    ".git/HEAD": "",
    ".ai/scratchpad.md": "",
    ".config/metalbrain.mjs": `export default {
  preferred: ["claude"],
  compass: "Test.",
  github: { planning: true, repository: "acme/tool" },
};
`,
    "AGENTS.md": listTexts("sections")
      .map((file) => renderReference(`sections/${file}`))
      .join("\n"),
    ...Object.fromEntries(
      listTexts("rules").map((file) => {
        return [`.claude/rules/${file}`, renderReference(`rules/${file}`)];
      }),
    ),
  });

  linkPackage(name, project.resolve(`node_modules/${name}`));

  const skills = listTexts("skills").flatMap((file) => {
    return ["agents", "skills", "add", file.slice(0, -".md".length), "--next"];
  });

  await run(program, [...args, ...skills, "sync", "--settings"], {
    cwd: project.root,
  });

  rmSync(project.resolve("node_modules"), { recursive: true });

  const files = readdirSync(project.root, {
    recursive: true,
    withFileTypes: true,
  });

  return new Map(
    files
      .filter((file) => file.isFile())
      .map((file) => {
        const path = join(file.parentPath, file.name);

        return [relative(project.root, path), readText(path)];
      }),
  );
}

test("the package exports the code paths and texts of engrenage's copy", () => {
  const own = readOwnExports();

  expect(keys(Object.fromEntries(own))).toEqual(
    expect.arrayContaining(["config", "sections/shell.md"]),
  );

  expect(listDifferences(own, readCopyExports())).toEqual([]);
});

test(
  "the package writes the agent files engrenage's copy writes",
  { timeout: binaryTimeout },
  async () => {
    const [own, copy] = await Promise.all([
      writeProject(
        [process.execPath, getExecutable()],
        manifest.name,
        ownReferences,
      ),
      writeProject(
        [join(packageRoot, "node_modules/.bin/metalbrain")],
        engrenage.name,
        copyReferences,
      ),
    ]);

    expect([...own.keys()]).toEqual(
      expect.arrayContaining([
        ".claude/agents/worker.md",
        ".claude/rules/planning-sheet.md",
        ".claude/settings.json",
        ".claude/skills/planning/SKILL.md",
      ]),
    );

    expect(listDifferences(own, copy)).toEqual([]);
  },
);
