import { globSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, test } from "vitest";

import {
  builtInDocuments,
  builtInInstructions,
  removedInstructions,
} from "#instructions/builtins";
import { readInstructionNames } from "#tests/helpers/readInstructionNames.ts";
import { runGit } from "#tests/helpers/runGit.ts";
import { gitDocuments, gitInstructions } from "#tools/git/agents/constants";
import {
  planningDocuments,
  planningInstructions,
} from "#tools/planning/agents/constants";
import { recordInstructions } from "#tools/records/agents/constants";

const root = fileURLToPath(new URL("../../../", import.meta.url));

interface NamedInstruction {
  readonly kind: string;
  readonly name: string;
  readonly formerNames?: readonly string[];
}

const instructions: readonly NamedInstruction[] = [
  ...builtInInstructions,
  ...recordInstructions,
  ...gitInstructions,
  ...gitDocuments,
  ...planningInstructions,
  ...planningDocuments,
  ...builtInDocuments,
];

function listNames(entries: readonly NamedInstruction[]): readonly string[] {
  return entries.map(({ kind, name }) => `${kind}:${name}`);
}

function listCoveredNames(
  entries: readonly NamedInstruction[],
): readonly string[] {
  return entries.flatMap(({ kind, name, formerNames = [] }) => {
    return [name, ...formerNames].map((known) => `${kind}:${known}`);
  });
}

function listReleases(): readonly string[] {
  return runGit(root, "tag", "--list", "v*").split("\n").filter(Boolean);
}

function readRelease(tag: string): ReadonlySet<string> {
  const files = runGit(root, "grep", "-lE", "kind: ", tag, "--", "src/*.ts")
    .split("\n")
    .filter(Boolean);

  return readInstructionNames(runGit(root, "show", ...files));
}

function findUncovered(
  tags: readonly string[],
  entries: readonly NamedInstruction[],
): readonly string[] {
  const covered = new Set(listCoveredNames(entries));

  const released = tags.flatMap((tag) => {
    return [...readRelease(tag)];
  });

  return [...new Set(released)].filter((name) => !covered.has(name)).toSorted();
}

test("the sources state every built-in instruction in the form releases are read by", () => {
  const source = globSync("src/**/*.ts", { cwd: root })
    .map((file) => readFileSync(`${root}${file}`, "utf-8"))
    .join("\n");

  expect([...readInstructionNames(source)].toSorted()).toEqual(
    listNames([...instructions, ...removedInstructions]).toSorted(),
  );
});

test("each built-in instruction a release offers keeps its name, a former name or a stated removal", () => {
  const releases = listReleases();

  expect(
    releases,
    "no release to compare with: run `git fetch --tags`",
  ).not.toEqual([]);

  expect(
    findUncovered(releases, instructions),
    "state each as one of `formerNames`, or in `removedInstructions`",
  ).toEqual(listNames(removedInstructions).toSorted());
});

test("a rename stating no former name is named", () => {
  const forgetful = instructions.map(({ kind, name }) => {
    return { kind, name };
  });

  expect(findUncovered(["v0.2.1"], forgetful)).toEqual([
    "agent:merger",
    "skill:merging",
  ]);
});
