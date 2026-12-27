import { expect, test } from "vitest";

import { instructionSlot } from "@auaust/metalbrain/instructions/constants";
import { collectExtensions } from "@auaust/nexus/extensions";
import type { InstructionEntry } from "@auaust/metalbrain/instructions";

test("another package offers metalbrain's slot from its declaration alone", () => {
  const agent = {
    kind: "agent",
    name: "helper",
    category: "fixture",
    description: "Helps.",
    effort: "high",
    efforts: {
      complex: "max",
    },
    runtimes: {
      claude: { tools: ["Read"] },
    },
    gate: true,
    thoroughness: "scoped",
    ceiling: 100_000,
    body: "skills/guide",
  } as const satisfies InstructionEntry;

  const registry = collectExtensions(
    [
      {
        name: "host",
        package: {
          name: "@acme/host",
          version: "1.0.0",
        },
        owns: {
          slots: { "agents.instructions": instructionSlot },
        },
        contributes: {
          "agents.instructions": [agent],
        },
      },
    ],
    {
      isActive: () => true,
    },
  );

  expect(registry.findings).toEqual([]);

  expect(
    registry.registered("agents.instructions").map(({ entry }) => entry),
  ).toEqual([agent]);
});
