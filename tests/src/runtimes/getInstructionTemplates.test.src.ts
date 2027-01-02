import { describe, expect, test } from "vitest";

import { createHookCommand } from "#harnesses/claude";
import {
  claudeStopHook,
  claudeThoroughnessHookArgs,
} from "#harnesses/claude/constants";
import { metalbrainHook } from "#runtimes/constants";
import { getInstructionTemplates } from "#runtimes/operations/getInstructionTemplates.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { defineEntries } from "#tests/helpers/defineEntries.ts";
import { loadOwnSource } from "#tests/helpers/loadOwnSource.ts";
import { loadInstructionInputs } from "#workflows/commands";
import { hookRoots } from "#workflows/commands/constants";

const thoroughnessHook = [
  {
    matcher: "*",
    hooks: [
      {
        type: "command",
        command: createHookCommand(
          `${claudeThoroughnessHookArgs} standard`,
          hookRoots,
          metalbrainHook,
        ),
      },
    ],
  },
];

async function render(agent: object) {
  const project = createTemporaryProject({
    ".config/metalbrain.mjs": 'export default { preferred: ["claude"], extensions: ["@fixtures/instructions"] };',
    "node_modules/@fixtures/instructions/package.json": JSON.stringify({
      name: "@fixtures/instructions",
      type: "module",
      exports: {
        "./agents": "./agents.js",
        "./metalbrain/agents/*.md": "./metalbrain/agents/*.md",
      },
    }),
    "node_modules/@fixtures/instructions/agents.js": `export default ${JSON.stringify(
      {
        instructions: defineEntries([
          {
            kind: "agent",
            name: "helper",
            description: "Helper",
            ...agent,
          },
        ]),
      },
    )};`,
    "node_modules/@fixtures/instructions/metalbrain/agents/helper.md": "# Helper\n",
  });

  return getInstructionTemplates(
    await loadInstructionInputs(await loadOwnSource(project.root)),
  );
}

async function renderFrontmatter(agent: object) {
  const { agents } = await render(agent);

  return agents[0]?.files[0]?.frontmatter?.values;
}

describe("getInstructionTemplates", () => {
  test("rejects an invalid agent setting, naming the agent", async () => {
    await expect(render({ effort: "extreme" })).rejects.toThrow(
      /Agent "helper" entry[\s\S]*received "extreme"[\s\S]*effort/,
    );
  });

  test("renders the stop hook for a gated agent, without its gate and efforts keys", async () => {
    expect(
      await renderFrontmatter({
        efforts: { complex: "high" },
        gate: true,
      }),
    ).toEqual({
      name: "helper",
      description: "Helper",
      hooks: {
        PreToolUse: thoroughnessHook,
        Stop: [
          {
            hooks: [
              {
                type: "command",
                command: createHookCommand(
                  claudeStopHook.args,
                  hookRoots,
                  claudeStopHook.program,
                ),
              },
            ],
          },
        ],
      },
    });
  });

  test("renders an ungated agent's tool allowlist and thoroughness hook alone", async () => {
    expect(
      await renderFrontmatter({
        runtimes: {
          claude: { tools: ["Bash", "Read"] },
        },
      }),
    ).toEqual({
      name: "helper",
      description: "Helper",
      tools: ["Bash", "Read"],
      hooks: {
        PreToolUse: thoroughnessHook,
      },
    });
  });
});
