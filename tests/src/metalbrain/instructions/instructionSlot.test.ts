import { expect, test } from "vitest";

import { instructionSlot } from "@auaust/metalbrain/instructions/constants";
import { defineInstruction } from "@auaust/metalbrain/instructions/form";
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

  expect(registry.findings.map(({ kind }) => kind)).toEqual(["upgraded"]);

  expect(
    registry.registered("agents.instructions").map(({ entry }) => entry),
  ).toEqual([
    {
      kind: "agent",
      name: "helper",
      former: agent,
    },
  ]);
});

const rule = defineInstruction({
  kind: "rule",
  name: "commands",
  category: "fixture",
  title: "Commands",
  description: "How commands are written.",
  paths: [
    "src/**",
    {
      kind: "fact",
      package: "@auaust/metalbrain",
      name: "code-files",
    },
  ],
  body: {
    text: "rules/commands",
    slots: {
      guides: {
        kind: "read",
        documents: [
          {
            package: "@acme/other",
            document: "guide",
          },
          {
            text: "shared/local",
            slots: {
              word: { kind: "value", value: "one" },
            },
          },
        ],
        need: "always",
        join: "and",
      },
      present: {
        kind: "condition",
        test: { kind: "file", file: "a.md" },
      },
    },
  },
});

function readContribution(version: string, entries: readonly unknown[]) {
  const registry = collectExtensions(
    [
      {
        name: "metalbrain",
        package: {
          name: "@auaust/metalbrain",
          version: "1.0.0",
        },
        owns: {
          slots: { "agents.instructions": instructionSlot },
        },
      },
      {
        name: "@acme/rules",
        package: {
          name: "@acme/rules",
          version: "1.0.0",
        },
        contributes: {
          "agents.instructions": { version, entries: entries as never },
        },
      },
      {
        name: "@acme/other",
        package: {
          name: "@acme/other",
          version: "1.0.0",
        },
        contributes: {
          "agents.instructions": {
            version: "2.0",
            entries: [{ ...rule, name: "other" }],
          },
        },
      },
    ],
    {
      isActive: () => true,
    },
  );

  return {
    entries: registry
      .registered("agents.instructions")
      .map(({ entry }) => entry),
    findings: registry.findings.map(({ severity, message }) => {
      return { severity, update: /Update (\S+)\.$/u.exec(message)?.[1] };
    }),
  };
}

const kept = { ...rule, name: "other" };

test("a contribution stating the definitions' version is read whole", () => {
  expect(readContribution("2.0", [rule])).toEqual({
    entries: [rule, kept],
    findings: [],
  });
});

test("an entry holding an unknown part is refused, naming metalbrain to update", () => {
  const later = {
    ...rule,
    body: {
      text: "rules/later",
      slots: {
        x: { kind: "later" },
      },
    },
  };

  expect(() => readContribution("2.1", [later])).toThrow(
    /body\.slots\.x\.kind.*Update @auaust\/metalbrain\./u,
  );
});
