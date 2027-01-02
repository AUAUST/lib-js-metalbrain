import { vi } from "vitest";

import { openProject } from "@auaust/metalbrain/hosting/v1";

import { createHostFilesystem } from "#tests/doubles/createHostFilesystem.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { linkPackage } from "#tests/helpers/linkPackage.ts";
import type { LogDeclaration } from "#instructions";

/**
 * Opens a project linking metalbrain, whose config states what is given, as a
 * host does over `files`.
 */
export async function openHostedProject(
  {
    preferred,
    ...stated
  }: {
    readonly preferred?: readonly string[];
    readonly codeFiles?: readonly string[];
    readonly github?: object;
    readonly extensions?: readonly string[];
    readonly logs?: readonly LogDeclaration[];
  } = {},
  files: Readonly<Record<string, string>> = {},
) {
  const project = createTemporaryProject({
    ".git/HEAD": "",
    "package.json": '{"type":"module"}',
    ".config/metalbrain.mjs": `export default ${JSON.stringify(stated)};`,
    "AGENTS.md": `<!-- @reference @auaust/metalbrain/sections/shell.md -->\n<!-- @end -->\n`,
    ".claude/rules/plain.md": "Plain.\n",
    ...files,
  });

  linkPackage(
    "@auaust/metalbrain",
    project.resolve("node_modules/@auaust/metalbrain"),
  );

  const reporter = { warn: vi.fn(), info: vi.fn() };

  const opened = await openProject(project.root, {
    reporter,
    filesystem: createHostFilesystem(project.root),
    preferred,
  });

  if (opened === undefined) {
    throw new Error("The project holds no configuration");
  }

  return {
    files: project,
    project: opened,
    reporter,
  };
}
