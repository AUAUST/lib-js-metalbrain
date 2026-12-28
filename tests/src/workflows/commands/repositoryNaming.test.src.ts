import { expect, test, vi } from "vitest";

import { createTestReporter } from "#tests/doubles/createTestReporter.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { createClaudeHost } from "#workflows/commands/adapters/createClaudeHost.ts";
import { createConfigProvider } from "#workflows/commands/adapters/createConfigProvider.ts";

vi.mock("#tools/planning/host", () => {
  throw new Error("planning was loaded");
});

vi.mock("#tools/planning/contract", () => {
  throw new Error("planning was loaded");
});

vi.mock("#tools/planning/reads", () => {
  throw new Error("planning was loaded");
});

vi.mock("#tools/planning/writes", () => {
  throw new Error("planning was loaded");
});

vi.mock("#tools/planning/drafts", () => {
  throw new Error("planning was loaded");
});

vi.mock("#tools/planning/agents", () => {
  throw new Error("planning was loaded");
});

test("names a project's repositories with planning off without loading planning", async () => {
  const { root } = createTemporaryProject({
    ".config/metalbrain.mjs": `export default {
      github: {
        repository: "acme/site",
        planning: false,
        repositories: { kit: { repository: "acme/kit", visibility: "public" } },
      },
    };`,
  });

  const host = createClaudeHost(() => {
    return Promise.resolve(
      createConfigProvider({
        loadFallback() {
          return Promise.reject(new Error("no config found"));
        },
        getReporter: createTestReporter,
      }),
    );
  });

  const references = await host.loadReferences(root);

  expect(await references.repository()).toBe("acme/site");

  expect([...(await references.registry())]).toContainEqual([
    "kit",
    "acme/kit",
  ]);
});
