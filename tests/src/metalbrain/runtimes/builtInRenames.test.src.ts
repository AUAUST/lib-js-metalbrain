import { expect, test } from "vitest";

import { keys } from "@auaust/toolkit/object";

import { checkAgentFiles, writeAgentFiles } from "#metalbrain/commands";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { loadOwnSource } from "#tests/helpers/loadOwnSource.ts";

const capsFile = ".config/metalbrain/word-caps.json";

function block(path: string): string {
  return `<!-- @reference @auaust/metalbrain/${path}.md -->\n\nFormer text.\n\n<!-- @end -->\n`;
}

test.each([
  {
    caps: "former",
    agent: "merger",
    skill: "merging",
  },
  {
    caps: "current",
    agent: "reviewer",
    skill: "reviewing",
  },
])(
  "a project holding the merging skill and its agent gets reviewing and reviewer, its word caps under their $caps names",
  async ({ agent, skill }) => {
    const project = createTemporaryProject({
      ".config/metalbrain.mjs": 'export default { preferred: ["claude"] };',
      "AGENTS.md": "Instructions\n",
      [capsFile]: JSON.stringify({
        [`agent:${agent}`]: 100,
        main: 100,
        [`skill:${skill}`]: 100,
      }),
      ".claude/agents/merger.md": `---\nname: merger\n---\n\n${block("skills/merging")}\nAgent line\n`,
      ".claude/skills/merging/SKILL.md": `---\nname: merging\n---\n\n${block("skills/merging")}\nSkill line\n`,
      ".claude/skills/merging/review.md": block("shared/review"),
    });

    const source = await loadOwnSource(project.root);

    await writeAgentFiles(source);

    expect(await checkAgentFiles(source, { checks: ["word-caps"] })).toEqual(
      [],
    );

    await source.filesystem.flush();

    expect(
      await source.filesystem.glob([
        ".claude/skills/*/SKILL.md",
        ".claude/agents/*",
      ]),
    ).toEqual([
      ".claude/agents/reviewer.md",
      ".claude/skills/reviewing/SKILL.md",
    ]);

    expect(await source.filesystem.glob(".claude/skills/merging/**")).toEqual(
      [],
    );

    expect(project.read(".claude/agents/reviewer.md")).toMatch(
      /name: reviewer\n[^]*skills\/reviewing\.md[^]*Agent line/,
    );

    expect(project.read(".claude/skills/reviewing/SKILL.md")).toMatch(
      /name: reviewing\n[^]*skills\/reviewing\.md[^]*Skill line/,
    );

    expect(keys(JSON.parse(project.read(capsFile)))).toEqual([
      "agent:reviewer",
      "main",
      "skill:reviewing",
    ]);
  },
);
