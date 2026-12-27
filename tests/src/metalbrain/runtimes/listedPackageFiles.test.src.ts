import { existsSync } from "node:fs";

import { describe, expect, test } from "vitest";

import { entries, keys } from "@auaust/toolkit/object";

import {
  checkAgentFiles,
  loadInstructionInputs,
  writeAgentFiles,
} from "#metalbrain/commands";
import { addAgentSkills } from "#metalbrain/runtimes";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { loadOwnSource } from "#tests/helpers/loadOwnSource.ts";
import { renderInstructionPackage } from "#tests/helpers/renderInstructionPackage.ts";

const name = "@fixtures/subject";

const body = "---\ntitle: Subject\ndescription: The subject.\n---\n\nKnow the subject.\n";

const instructions = [
  {
    kind: "rule",
    name: "subject",
    category: "fixture",
    paths: ["subject/**"],
  },
  {
    kind: "skill",
    name: "guide",
    category: "fixture",
  },
  {
    kind: "agent",
    name: "guide-agent",
    category: "fixture",
    description: "Guides.",
    body: "skills/guide",
  },
  {
    kind: "agent",
    name: "helper",
    category: "fixture",
    description: "Helps.",
  },
];

const helperOff = {
  [name]: {
    "agents.instructions": { "agent/helper": false },
  },
};

/**
 * A project whose own config states `extensions`, the package installed.
 */
function createProject(extensions: unknown) {
  return createTemporaryProject({
    ".config/metalbrain.mjs": `export default { preferred: ["claude"], extensions: ${JSON.stringify(extensions)} };`,
    "AGENTS.md": "Instructions\n",
    ...renderInstructionPackage(
      name,
      {
        instructions,
      },
      {
        "rules/subject.md": body,
        "skills/guide.md": body,
        "agents/helper.md": "Know the subject.\n",
        "skills/guide/steps.md": "Take the steps.\n",
      },
    ),
  });
}

test("a renamed skill and agent keep the readers, word caps and installed files naming them as before", async () => {
  const project = createTemporaryProject({
    ".config/metalbrain.mjs": `export default { preferred: ["claude"], extensions: ["${name}"] };`,
    "AGENTS.md": "Instructions\n",
    ".config/metalbrain/word-caps.json": JSON.stringify({
      "main": 10,
      "skill:manual": 20,
      "agent:guide-agent": 20,
      "agent:aide": 20,
    }),
    ".claude/agents/aide.md": `${block(`${name}/metalbrain/agents/aide.md`)}<!-- @end -->\n\nAgent line\n`,
    ".claude/skills/manual/SKILL.md": `${block(`${name}/metalbrain/skills/manual.md`)}<!-- @end -->\n\nProject line\n`,
    ".claude/agents/guide-agent.md": `${block(`${name}/metalbrain/skills/manual.md`)}<!-- @end -->\n`,
    ...renderInstructionPackage(
      name,
      {
        instructions: [
          {
            kind: "rule",
            name: "subject",
            category: "fixture",
            readers: { "skills/manual": "always" },
          },
          {
            kind: "skill",
            name: "guide",
            formerNames: ["manual"],
            category: "fixture",
          },
          {
            kind: "agent",
            name: "guide-agent",
            category: "fixture",
            description: "Guides.",
            body: "skills/guide",
          },
          {
            kind: "agent",
            name: "helper",
            formerNames: ["aide"],
            category: "fixture",
            description: "Helps.",
          },
        ],
      },
      {
        "rules/subject.md": body,
        "skills/guide.md": body,
        "agents/helper.md": "Know the subject.\n",
      },
    ),
  });

  const source = await loadOwnSource(project.root);

  const { instructions: registry } = await loadInstructionInputs(source);

  expect(
    registry.find(({ entry }) => entry.name === "guide")?.readings,
  ).toEqual({ "rules/subject": "always" });

  await writeAgentFiles(source);

  expect(await checkAgentFiles(source, { checks: ["word-caps"] })).toEqual([]);

  await source.filesystem.flush();

  expect(
    keys(JSON.parse(project.read(".config/metalbrain/word-caps.json"))),
  ).toEqual(["agent:guide-agent", "agent:helper", "main", "skill:guide"]);

  expect(
    await source.filesystem.glob([".claude/skills/*/*", ".claude/agents/*"]),
  ).toEqual([
    ".claude/agents/guide-agent.md",
    ".claude/agents/helper.md",
    ".claude/skills/guide/SKILL.md",
  ]);

  expect(project.read(".claude/agents/helper.md")).toMatch(
    /agents\/helper\.md[^]*Agent line/,
  );

  expect(project.read(".claude/skills/guide/SKILL.md")).toMatch(
    /skills\/guide\.md[^]*Know the subject\.[^]*Project line/,
  );
});

function block(reference: string): string {
  return `<!-- @reference ${reference} -->\n\nKnow the subject.\n\n`;
}

const end = "<!-- @end -->\n";

const section = `${name}/metalbrain/sections/subject.md`;

async function sync(root: string) {
  const source = await loadOwnSource(root);

  await writeAgentFiles(source, { parts: ["instructions"] });

  await source.filesystem.flush();
}

describe("the files of a listed package", () => {
  test("follow a renamed skill though the project's instruction files leave them out", async () => {
    const reference = `${name}/metalbrain/skills`;

    const project = createTemporaryProject({
      ".config/metalbrain.mjs": `export default { preferred: ["claude"], instructionFiles: ["AGENTS.md"], extensions: ["${name}"] };`,
      "AGENTS.md": "Instructions\n",
      ".claude/skills/manual/SKILL.md": `${block(`${reference}/manual.md`)}${end}\nProject line\n`,
      ...renderInstructionPackage(
        name,
        {
          instructions: [
            {
              kind: "skill",
              name: "guide",
              formerNames: ["manual"],
              category: "fixture",
            },
          ],
        },
        {
          "skills/guide.md": body,
        },
      ),
    });

    await sync(project.root);

    expect(existsSync(project.resolve(".claude/skills/manual"))).toBe(false);

    expect(project.read(".claude/skills/guide/SKILL.md")).toMatch(
      /skills\/guide\.md[^]*Project line/,
    );
  });

  test("removes only its blocks from files holding project text once unlisted", async () => {
    const project = createProject([]);

    const skill = `${name}/metalbrain/skills/guide.md`;
    const shared = `${name}/metalbrain/shared/steps.md`;
    const kept = block("@auaust/metalbrain/sections/shell.md");
    const header = "---\nname: guide\ndescription: Ours.\n---\n\n";

    const files = [
      {
        file: ".claude/rules/subject.md",
        before: `Ours.\n\n${block(`${name}/metalbrain/rules/subject.md`)}${block(section)}${end}\nAlso ours.\n`,
        after: "Ours.\n\nAlso ours.\n",
      },
      {
        file: ".claude/skills/guide/SKILL.md",
        before: `${header}${block(skill)}${end}\nOurs.\n`,
        after: `${header}Ours.\n`,
      },
      {
        file: ".claude/skills/guide/steps.md",
        before: `${block(shared)}${end}\nOurs.\n`,
        after: "Ours.\n",
      },
      {
        file: ".claude/agents/guide-agent.md",
        before: `${header}Ours.\n\n${block(skill)}${end}`,
        after: `${header}Ours.\n`,
      },
      {
        file: "AGENTS.md",
        before: `Ours.\n\n${kept}${block(section)}${block(section)}${end}\nAlso ours.\n`,
        after: `Ours.\n\n${kept}${end}\nAlso ours.\n`,
      },
    ];

    for (const { file, before } of files) {
      project.write(file, before);
    }

    await sync(project.root);

    for (const { file, after } of files) {
      expect(project.read(file)).toBe(after);
    }
  });

  test("removes a skill it dropped and an agent turned off while listed, keeping the rest", async () => {
    const project = createProject(helperOff);

    const source = await loadOwnSource(project.root);

    await addAgentSkills(await loadInstructionInputs(source), ["guide"]);

    await source.filesystem.flush();

    const skills = `${name}/metalbrain/skills`;
    const header = "---\nname: tour\ndescription: A tour.\n---\n\n";
    const dropped = ".claude/skills/tour/SKILL.md";
    const own = ".claude/skills/ours/SKILL.md";

    const removed = {
      ".claude/skills/former/SKILL.md": `${skills}/former.md`,
      ".claude/skills/tour/steps.md": `${skills}/tour/steps.md`,
      ".claude/agents/helper.md": `${name}/metalbrain/agents/helper.md`,
    };

    for (const [file, reference] of entries(removed)) {
      project.write(file, `${header}${block(reference)}${end}`);
    }

    project.write(
      dropped,
      `${header}${block(`${skills}/tour.md`)}${end}\nOurs.\n`,
    );

    project.write(
      own,
      `Ours.\n\n<!-- @reference ${skills}/guide/steps.md -->\n\nTake the steps.\n\n${end}`,
    );

    const unchanged = [
      ".claude/skills/guide/SKILL.md",
      ".claude/skills/guide/steps.md",
      ".claude/agents/guide-agent.md",
      own,
    ];

    const before = unchanged.map((file) => project.read(file));

    await sync(project.root);

    expect(
      keys(removed).filter((file) => existsSync(project.resolve(file))),
    ).toEqual([]);

    expect(project.read(dropped)).toBe(`${header}Ours.\n`);

    expect(unchanged.map((file) => project.read(file))).toEqual(before);
  });

  test("keeps AGENTS.md and its blocks while listed, and the file alone once unlisted", async () => {
    const content = `${block(section)}${end}`;

    const listed = createProject([name]);
    const unlisted = createProject([]);

    for (const project of [listed, unlisted]) {
      project.write("AGENTS.md", content);

      await sync(project.root);
    }

    expect(listed.read("AGENTS.md")).toBe(content);
    expect(unlisted.read("AGENTS.md")).toBe("");
  });
});
