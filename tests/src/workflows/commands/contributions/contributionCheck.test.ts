import { expect, test } from "vitest";

import {
  findContributionViolations,
  findHelpViolations,
} from "@auaust/metalbrain/instructions/check";
import { entries, keys, record } from "@auaust/toolkit/object";

import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { renderInstructionPackage } from "#tests/helpers/renderInstructionPackage.ts";

const own = "@fixtures/own";
const other = "@fixtures/other";
const absent = "@fixtures/absent";
const metalbrain = "@auaust/metalbrain";

function createPackage(
  slots: Readonly<Record<string, object>>,
  documents: readonly object[] = [],
) {
  const checked = renderInstructionPackage(
    own,
    {
      instructions: {
        version: "2.0",
        entries: [
          {
            kind: "section",
            name: "subject",
            category: "fixture",
            title: "Subject",
            description: "The subject.",
            body: { text: "sections/subject", slots },
          },
          ...documents,
        ],
      },
    },
    {
      "sections/subject.md": keys(slots)
        .map((slot) => `{{#${slot}}}\nHeld.\n{{/${slot}}}\n`)
        .join("\n"),
      "documents/method.md": "Method: {{detail}}\n",
    },
  );

  return createTemporaryProject({
    ...record(
      entries(checked).map(([file, content]) => {
        return [file.replace(`node_modules/${own}/`, ""), content];
      }),
    ),
    ...renderInstructionPackage(
      other,
      {
        instructions: {
          version: "2.0",
          entries: [
            {
              kind: "agent",
              name: "helper",
              category: "fixture",
              description: "Helps.",
              body: { text: "agents/helper" },
            },
            {
              kind: "document",
              name: "method",
              formerNames: ["way"],
              text: "documents/method",
            },
          ],
        },
      },
      {
        "agents/helper.md": "Help.\n",
        "documents/method.md": "Method.\n",
      },
    ),
  });
}

function limits(...args: readonly string[]) {
  return {
    kind: "fact",
    package: metalbrain,
    name: "agent-limits",
    args,
  };
}

function testDocument(owner: string, document: string) {
  return {
    kind: "condition",
    test: {
      kind: "document",
      package: owner,
      document,
    },
  };
}

function testExtension(owner: string, name = owner) {
  return {
    kind: "condition",
    test: {
      kind: "extension",
      package: owner,
      name,
    },
  };
}

test("a package's check knows what itself, the packages it names and metalbrain register", async () => {
  const { root } = createPackage({
    agents: limits("helper", "worker", "planner"),
    way: testDocument(other, "way"),
    review: testDocument(metalbrain, "review"),
    self: testExtension(own),
    other: testExtension(other),
    planning: testExtension(metalbrain, `${metalbrain}/planning`),
  });

  await expect(
    findContributionViolations({
      name: own,
      root,
      packages: [other],
    }),
  ).resolves.toEqual([]);
});

test("a package's check refuses a name no package registers, and apart a package not installed", async () => {
  const { root } = createPackage(
    {
      agents: limits("stranger"),
      unpublished: testDocument(other, "unpublished"),
      undeclared: testExtension(other, "undeclared"),
      missing: testDocument(absent, "method"),
      off: testExtension(absent),
    },
    [
      {
        kind: "document",
        name: "steps",
        text: "documents/method",
      },
    ],
  );

  const unknown = `of ${absent}, which is not installed or not named to the check`;

  await expect(
    findContributionViolations({
      name: own,
      root,
      packages: [other, absent],
    }),
  ).resolves.toEqual([
    'sections/subject: gives the fact "agent-limits" the unknown stranger',
    `sections/subject: names the document "unpublished", which ${other} does not publish`,
    `sections/subject: tests the extension "undeclared", which ${other} does not declare`,
    `sections/subject: names the document "method", ${unknown}`,
    `sections/subject: tests the extension "${absent}", ${unknown}`,
    "documents/method: nothing fills {{detail}}",
  ]);
});

test("a package's check refuses a rule's unknown reader with the closest name, taking a former one", async () => {
  function createRule(name: string, reader: string) {
    return {
      kind: "rule",
      name,
      category: "fixture",
      title: "Rule",
      description: "A rule.",
      readers: {
        [reader]: "always",
      },
      body: {
        text: "documents/method",
        slots: { detail: limits() },
      },
    };
  }

  const { root } = createPackage({}, [
    createRule("current", "skills/implement"),
    createRule("former", "skills/merging"),
    createRule("contributed", "agents/helper"),
    createRule("misspelled", "skills/implment"),
  ]);

  const violations = await findContributionViolations({
    name: own,
    root,
    packages: [other],
  });

  expect(
    violations.filter((violation) => violation.includes("readers")),
  ).toEqual([
    expect.stringMatching(
      /^rule "misspelled": .*"skills\/implment".*skills\/implement/u,
    ),
  ]);
});

test("a package's check refuses an overlong description by its kind", async () => {
  function describeIn(kind: string, name: string, words: number) {
    return {
      kind,
      name,
      category: "fixture",
      ...(kind !== "agent" && { title: "Titled" }),
      description: "word ".repeat(words),
      body: {
        text: "documents/method",
        slots: {
          detail: { kind: "value", value: "plain" },
        },
      },
    };
  }

  const { root } = createPackage({}, [
    describeIn("rule", "fitting", 30),
    describeIn("rule", "overlong", 31),
    describeIn("agent", "capped", 100),
    describeIn("agent", "wordy", 101),
  ]);

  await expect(
    findContributionViolations({ name: own, root }),
  ).resolves.toEqual([
    'rule "overlong": `description` holds 31 words, over 30; shorten it',
    'agent "wordy": `description` holds 101 words, over 100; shorten it',
  ]);
});

test("a package's check refuses a statement of when it helps that projects would ignore", async () => {
  function check(manifest: object) {
    const { root } = createTemporaryProject({
      "package.json": JSON.stringify({ name: own, ...manifest }),
    });

    return findHelpViolations({ root });
  }

  await expect(
    check({
      metalbrain: { version: "1.0", helps: "Building a command-line program." },
    }),
  ).resolves.toEqual([]);

  await expect(
    check({
      metalbrain: { version: "1.0", helps: "a".repeat(161) },
    }),
  ).resolves.toEqual([
    "package.json: `metalbrain.helps`: Expected at most 160 characters",
  ]);

  await expect(check({})).resolves.toEqual([
    expect.stringMatching(/^package\.json: `metalbrain`: /u),
  ]);
});
