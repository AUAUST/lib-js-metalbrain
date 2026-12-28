import { describe, expect, test } from "vitest";

import {
  createConfigProvider,
  loadInstructionInputs,
  loadInstructionRegistry,
} from "#metalbrain/commands";
import { findContributionViolations } from "#metalbrain/commands/contributions";
import { listUnresolvedFindings } from "#metalbrain/commands/operations/listUnresolvedFindings.ts";
import { addAgentRules } from "#metalbrain/instructions";
import { createTestReporter } from "#tests/doubles/createTestReporter.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { refuseFallback } from "#tests/helpers/refuseFallback.ts";
import { renderInstructionPackage } from "#tests/helpers/renderInstructionPackage.ts";

const name = "@fixtures/subject";

function ask(fact: string) {
  return {
    kind: "fact",
    package: name,
    name: fact,
  };
}

const folder = {
  kind: "fact",
  name: "folder",
  formerNames: ["directory"],
  holds: "text",
  description: "Where components live.",
};

const globs = {
  kind: "fact",
  name: "globs",
  holds: "globs",
  description: "The files components are in.",
  default: ["src/ui/**"],
};

const rule = {
  kind: "rule",
  name: "subject",
  category: "fixture",
  title: "Subject",
  description: "The subject.",
  paths: [ask("globs")],
  body: {
    text: "rules/subject",
    slots: { folder: ask("folder") },
  },
};

function createProject({
  facts = "{}",
  extensions = [name],
  entries = [folder, globs, rule],
  version = "2.1",
}: {
  facts?: string;
  extensions?: readonly string[];
  entries?: readonly object[];
  version?: string;
} = {}) {
  return createTemporaryProject({
    ".git/HEAD": "",
    "package.json": '{"type":"module"}',
    ".config/metalbrain.mjs": `export default { preferred: ["claude"], github: { repository: "acme/site", planning: false }, extensions: ${JSON.stringify(extensions)}, facts: ${facts} };\n`,
    ...renderInstructionPackage(
      name,
      {
        instructions: { version, entries },
      },
      {
        "rules/subject.md": "{{#folder}}\nIn {{folder}}.\n{{/folder}}\n\n{{^folder}}\nNowhere set.\n{{/folder}}\n",
      },
    ),
  });
}

function load({ root }: ReturnType<typeof createProject>) {
  return createConfigProvider({
    loadFallback: refuseFallback,
    getReporter: createTestReporter,
  }).load(root);
}

async function install(facts?: string) {
  const project = createProject(facts === undefined ? {} : { facts });

  const source = await load(project);

  await addAgentRules(await loadInstructionInputs(source), ["subject"]);

  await source.settleWrites();

  return project.read(".claude/rules/subject.md");
}

describe("the facts a package declares", () => {
  test("hold in its instructions what the project states, computed or under a former name", async () => {
    const text = await install(
      `async () => ({ "${name}": { directory: "app/parts", globs: ["app/**"] } })`,
    );

    expect(text).toContain("In app/parts.");
    expect(text).toContain("app/**");
    expect(text).not.toContain("src/ui/**");
  });

  test("hold their default unstated, else follow the text's handling of their absence", async () => {
    const text = await install();

    expect(text).toContain("Nowhere set.");
    expect(text).toContain("src/ui/**");
  });

  test.each([
    ["an undeclared name", `{ "${name}": { foldr: "a" } }`, /folder/u],
    ["a value of another kind", `{ "${name}": { globs: "a" } }`, /globs/u],
    [
      "no value for one with a default",
      `{ "${name}": { globs: [] } }`,
      /has a default/u,
    ],
    [
      "an unlisted package",
      '{ "@fixtures/other": { folder: "a" } }',
      /@fixtures\/other.*add it to `extensions`/u,
    ],
  ])("refuse %s", async (_case, facts, message) => {
    await expect(load(createProject({ facts }))).rejects.toThrow(message);
  });

  test.each([
    [
      "its package",
      {
        version: "3.0",
      },
    ],
    [
      "the fact",
      {
        version: "2.2",
        entries: [{ ...folder, holds: "later" }, globs, rule],
      },
    ],
  ])("only warn once stated, %s left out as too new", async (_case, given) => {
    const source = await load(
      createProject({ ...given, facts: `{ "${name}": { folder: "a" } }` }),
    );

    const findings = await source.loadFindings();

    expect(findings.map(({ message }) => message)).toContainEqual(
      expect.stringMatching(/`facts` states "folder"/u),
    );

    const registry = await loadInstructionRegistry(source);

    expect(registry.some(({ entry }) => entry.name === "subject")).toBe(false);

    const unresolved = await listUnresolvedFindings(source);

    expect(unresolved.map(({ message }) => message).join("\n")).not.toContain(
      `Update ${name}`,
    );
  });

  test("are covered by the package's check", async () => {
    function check(entries: readonly object[]) {
      const { root } = createProject({ entries });

      return findContributionViolations({ name, root });
    }

    await expect(check([folder, globs, rule])).resolves.toEqual([]);

    await expect(check([globs, rule])).resolves.toContainEqual(
      expect.stringContaining('names the fact "folder"'),
    );

    await expect(
      check([folder, { ...globs, default: "src/ui/**" }, rule]),
    ).rejects.toThrow(/default/u);
  });
});
