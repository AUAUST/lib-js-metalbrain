import { expect, test, vi } from "vitest";

import { createClaudeHost } from "#metalbrain/commands/adapters/createClaudeHost.ts";
import { createConfigProvider } from "#metalbrain/commands/adapters/createConfigProvider.ts";
import { createTestReporter } from "#tests/doubles/createTestReporter.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";

vi.mock("#metalbrain/planning", () => {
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
