import { expect, test } from "vitest";

import {
  defaultWordCaps,
  metalbrainFacts,
} from "@auaust/metalbrain/facts/constants";
import {
  collectReadings,
  defineDocument,
  defineInstruction,
  findDefinitionViolations,
  readMetalbrainFact,
  renderDocument,
  renderInstruction,
  type DocumentHost,
  type DocumentPart,
} from "@auaust/metalbrain/instructions/form";

const own = "@auaust/metalbrain";

function createHost(
  texts: Readonly<Record<string, string>>,
  owners: readonly string[] = [],
): DocumentHost {
  return {
    async readText(text) {
      return texts[text] ?? "";
    },
    findDocument({ document }) {
      return document === "guide" ? { text: "shared/guide" } : undefined;
    },
    locate: (text) => `.agents/${text}.md`,
    readFact(fact) {
      return readMetalbrainFact(fact, {
        facts: {
          owners,
          codeFiles: undefined,
          wordCaps: { ...defaultWordCaps, mode: "warn" },
        },
        agents: [
          {
            kind: "agent",
            name: "worker",
            category: "fixture",
            description: "",
          },
        ],
        renderAgentLimits: (agents) => agents.map(({ name }) => name).join(),
      });
    },
    hasExtension: (name) => name === "on",
    hasFile: async (file) => file === "present.md",
    hasDocument: ({ document }) => document === "guide",
  };
}

function render(
  text: string,
  slots: Readonly<Record<string, DocumentPart>>,
  owners?: readonly string[],
) {
  return renderDocument(
    { text: "body", slots },
    own,
    createHost({ body: text }, owners),
  );
}

function check(text: string, slots: Readonly<Record<string, DocumentPart>>) {
  return findDefinitionViolations(
    defineInstruction({
      kind: "section",
      name: "sample",
      category: "fixture",
      title: "Sample",
      description: "Samples.",
      body: { text: "body", slots },
    }),
    own,
    {
      ...createHost({ body: text }),
      facts: { [own]: metalbrainFacts },
    },
  );
}

const ownersFact = {
  kind: "fact",
  package: own,
  name: "owners",
} as const;

const on = {
  kind: "condition",
  test: { kind: "extension", name: "on" },
} as const satisfies DocumentPart;

const off = {
  kind: "condition",
  test: { kind: "extension", name: "off" },
} as const satisfies DocumentPart;

test.each([
  ["and", ["A"], "- Owned by A."],
  ["and", ["A", "B"], "- Owned by A and B."],
  ["and", ["A", "B", "C"], "- Owned by A, B, and C."],
  ["or", ["A"], "- Owned by A."],
  ["or", ["A", "B"], "- Owned by A or B."],
  ["or", ["A", "B", "C"], "- Owned by A, B, or C."],
] as const)(
  "a list joined by %s reads %j as a sentence",
  async (join, owners, text) => {
    await expect(
      render(
        "- Owned by {{owners}}.",
        {
          owners: { ...ownersFact, join },
        },
        owners,
      ),
    ).resolves.toBe(text);
  },
);

test.each([
  [["A"], "- A"],
  [["A", "B"], "- A\n- B"],
  [["A", "B", "C"], "- A\n- B\n- C"],
])("a list of %j stands one item per line", async (owners, text) => {
  await expect(
    render(
      "- {{owners}}",
      {
        owners: { ...ownersFact, join: "lines" },
      },
      owners,
    ),
  ).resolves.toBe(text);
});

test("a region between two list items leaves one list, kept or not", async () => {
  const text = "- a\n\n{{#x}}\n\n- b\n\n{{/x}}\n\n- c\n\nEnd.";

  await expect(render(text, { x: off })).resolves.toBe("- a\n- c\n\nEnd.");

  await expect(render(text, { x: on })).resolves.toBe("- a\n- b\n- c\n\nEnd.");
});

test("a region between paragraphs keeps them apart", async () => {
  const text = "One.\n\n{{#x}}\n\n- b\n\n{{/x}}\n\nTwo.";

  await expect(render(text, { x: off })).resolves.toBe("One.\n\nTwo.");

  await expect(render(text, { x: on })).resolves.toBe("One.\n\n- b\n\nTwo.");
});

test("regions test a fact, a file and a document, mid-sentence too", async () => {
  const text = "By {{#owners}}{{owners}}{{/owners}}{{^owners}}anyone{{/owners}}{{#file}}, filed{{/file}}{{#guide}}, guided{{/guide}}.";

  const slots = {
    owners: {
      ...ownersFact,
      join: "or",
    },
    file: {
      kind: "condition",
      test: { kind: "file", file: "absent.md" },
    },
    guide: {
      kind: "condition",
      test: {
        kind: "document",
        package: own,
        document: "guide",
      },
    },
  } as const;

  await expect(render(text, slots)).resolves.toBe("By anyone, guided.");

  await expect(render(text, slots, ["A"])).resolves.toBe("By A, guided.");

  await expect(check(text, slots)).resolves.toEqual([]);
});

test("a placed document fills its own slots, indented as its slot", async () => {
  const placed = defineDocument({
    text: "shared/placed",
    slots: {
      word: { kind: "value", value: "two" },
    },
  });

  await expect(
    renderDocument(
      {
        text: "body",
        slots: {
          placed: { kind: "place", document: placed },
        },
      },
      own,
      createHost({
        "body": "- {{placed}}",
        "shared/placed": "one\n\n{{word}}\n",
      }),
    ),
  ).resolves.toBe("- one\n\n  two");
});

test("what a document reads follows from its slots, by its strongest need", () => {
  const leaf = { text: "shared/leaf" };

  const nested = defineDocument({
    text: "shared/nested",
    slots: {
      leaf: {
        kind: "read",
        documents: [leaf],
        need: "always",
      },
    },
  });

  expect(
    collectReadings(
      {
        text: "body",
        slots: {
          nested: {
            kind: "read",
            documents: [nested],
            need: "condition",
          },
          guide: {
            kind: "read",
            documents: [{ package: own, document: "guide" }],
            need: "sessions",
          },
          placed: {
            kind: "place",
            document: nested,
          },
        },
      },
      createHost({}),
    ),
  ).toEqual({
    "shared/nested": "condition",
    "shared/leaf": "always",
    "shared/guide": "sessions",
  });
});

test("a rule takes its globs from facts and is left out without any", async () => {
  const rule = {
    kind: "rule",
    name: "sample",
    category: "fixture",
    title: "Sample",
    description: "Samples.",
    body: { text: "body" },
  } as const;

  const host = createHost({ body: "Text." });

  await expect(
    renderInstruction(
      {
        ...rule,
        paths: [
          "docs/**",
          {
            kind: "fact",
            package: own,
            name: "code-files",
          },
        ],
      },
      own,
      host,
    ),
  ).resolves.toEqual({
    frontmatter: { paths: ["docs/**", "**/*"] },
    body: "Text.",
  });

  await expect(
    renderInstruction({ ...rule, paths: [ownersFact] }, own, host),
  ).resolves.toBeUndefined();
});

test("an unknown argument of a fact is refused", async () => {
  await expect(
    render("{{limits}}", {
      limits: {
        kind: "fact",
        package: own,
        name: "agent-limits",
        args: ["nobody"],
      },
    }),
  ).rejects.toThrow('Unknown agent "nobody"');
});

test.each<[string, Readonly<Record<string, DocumentPart>>, string]>([
  ["{{gone}}", {}, "body: nothing fills {{gone}}"],
  [
    "Text.",
    {
      extra: on,
    },
    'body: "extra" fills no slot',
  ],
  [
    "{{#x}}Text.",
    {
      x: on,
    },
    'body: the region "x" is never closed',
  ],
  [
    "{{#owners}}{{owners}}{{/owners}}",
    {
      owners: ownersFact,
    },
    "body: {{owners}} places a list without a join",
  ],
  [
    "{{owners}}",
    {
      owners: { ...ownersFact, join: "and" },
    },
    "body: {{owners}} stands outside {{#owners}}, while a project may leave its fact unstated",
  ],
  [
    "{{fact}}",
    {
      fact: {
        kind: "fact",
        package: own,
        name: "nothing",
      },
    },
    `body: names the fact "nothing", which ${own} does not declare`,
  ],
  [
    "{{caps}}",
    {
      caps: {
        kind: "fact",
        package: own,
        name: "word-caps",
        args: ["tweet"],
      },
    },
    'body: gives the fact "word-caps" the unknown tweet',
  ],
  [
    "{{read}}",
    {
      read: {
        kind: "read",
        need: "always",
        documents: [{ package: own, document: "nothing" }],
      },
    },
    `body: names the document "nothing", which ${own} does not publish`,
  ],
])("the check refuses %j", async (text, slots, violation) => {
  await expect(check(text, slots)).resolves.toEqual([violation]);
});
