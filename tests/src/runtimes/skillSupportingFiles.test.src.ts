import { describe, expect, test } from "vitest";

import { addAgentSkills } from "#runtimes/operations/addAgentSkills.ts";
import { createReferenceFiller } from "#runtimes/operations/createReferenceFiller.ts";
import { checkInstalledAgents } from "#tests/helpers/checkInstalledAgents.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { defineEntries } from "#tests/helpers/defineEntries.ts";
import { loadOwnSource } from "#tests/helpers/loadOwnSource.ts";
import { renderInstructionPackage } from "#tests/helpers/renderInstructionPackage.ts";
import { loadInstructionInputs, writeAgentFiles } from "#workflows/commands";

const reference = "@fixtures/skills/metalbrain/skills/guide/notes.md";

const skillReference = "@fixtures/skills/metalbrain/skills/guide.md";

const synced = [".claude/skills/guide/notes.md"];

function createProject({
  file = "notes",
  snippet,
}: {
  file?: string;
  snippet?: string;
} = {}) {
  const body = {
    text: "skills/guide",
    slots: {
      file: {
        kind: "read",
        documents: [{ text: `skills/guide/${file}` }],
        need: "condition",
      },
    },
  };

  return createTemporaryProject({
    ".config/metalbrain.mjs": 'export default { preferred: ["claude"], extensions: ["@fixtures/skills"], snippetsDir: "snippets" };',
    "AGENTS.md": "Instructions\n",
    ...renderInstructionPackage(
      "@fixtures/skills",
      {
        instructions: defineEntries([
          {
            kind: "skill",
            name: "guide",
            body,
          },
          {
            kind: "agent",
            name: "guider",
            body,
          },
        ]),
      },
      {
        "skills/guide.md": "# Guide\n\nRead {{file}}.\n",
        [`skills/guide/${file}.md`]: "# Notes\n\nRead on demand.\n",
      },
    ),
    ...(snippet !== undefined && {
      [`snippets/${skillReference}`]: `# Guide\n\nOverridden:\n\n${snippet}\n<!-- @end -->\n`,
    }),
  });
}

async function install(
  project: ReturnType<typeof createProject>,
  names: readonly string[] = ["guide"],
) {
  const source = await loadOwnSource(project.root);

  await addAgentSkills(await loadInstructionInputs(source), names);

  await source.filesystem.flush();

  return source.filesystem;
}

async function sync(project: ReturnType<typeof createProject>) {
  const source = await loadOwnSource(project.root);

  await writeAgentFiles(source, { parts: ["instructions"] });

  await source.filesystem.flush();

  return source;
}

describe("skill supporting files", () => {
  test("syncs beside each runtime's SKILL.md, filled through its reference marker, and checks current", async () => {
    const project = createProject();

    const filesystem = await install(project);

    for (const file of synced) {
      await filesystem.remove(file);
    }

    await filesystem.flush();

    const source = await sync(project);

    for (const file of synced) {
      expect(project.read(file)).toBe(
        `<!-- @reference ${reference} -->\n\n# Notes\n\nRead on demand.\n\n<!-- @end -->\n`,
      );
    }

    const findings = await checkInstalledAgents(source);

    expect(
      findings
        .filter(({ message }) => message.includes("skills/guide/"))
        .map(({ status, message }) => `${status} ${message.split(":")[0]}`),
    ).toEqual([
      "configured .claude/skills/guide/SKILL.md",
      "configured .claude/skills/guide/notes.md",
    ]);
  });

  test("lets an agent skill reach its supporting file through its rendered path", async () => {
    const project = createProject({ file: "mode" });

    const filesystem = await install(project);

    expect(await filesystem.exists(".claude/skills/guide/mode.md")).toBe(true);

    const source = await sync(project);

    for (const file of [
      ".claude/agents/guider.md",
      ".claude/skills/guide/SKILL.md",
    ]) {
      expect(project.read(file)).toContain("`.claude/skills/guide/mode.md`");
    }

    const findings = await checkInstalledAgents(source);

    expect(
      findings
        .filter(({ message }) => /guide\/|guider/.test(message))
        .map(({ status, message }) => `${status} ${message.split(":")[0]}`),
    ).toEqual([
      "configured .claude/skills/guide/SKILL.md",
      "configured .claude/skills/guide/mode.md",
      "configured .claude/agents/guider.md",
    ]);
  });

  test.each([
    ["@skill-file notes.md", "`.claude/skills/guide/notes.md`"],
    ["@shared-file analysis.md", "`.claude/skills/guide/analysis.md`"],
    ["@shared-body design.md", "## Design criteria"],
  ])(
    "renders %s in a snippet overriding the skill",
    async (directive, rendered) => {
      const project = createProject({ snippet: `<!-- ${directive} -->` });

      await install(project);

      const source = await loadOwnSource(project.root);

      const fill = createReferenceFiller(await loadInstructionInputs(source));

      const filled = await fill(
        [skillReference],
        ".claude/skills/guide/SKILL.md",
      );

      expect(filled).toMatchObject({
        body: expect.stringContaining("Overridden:"),
      });

      expect(filled).toMatchObject({ body: expect.stringContaining(rendered) });
    },
  );

  test("fails on a snippet naming no supporting file, listing the skill's", async () => {
    const project = createProject({
      snippet: "<!-- @skill-file missing.md -->",
    });

    const source = await loadOwnSource(project.root);

    const fill = createReferenceFiller(await loadInstructionInputs(source));

    await expect(
      fill([skillReference], ".claude/skills/guide/SKILL.md"),
    ).rejects.toThrow(
      'Expected one supporting file of skill "guide": notes.md',
    );
  });
});
