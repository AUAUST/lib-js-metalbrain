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
  type DefinitionHost,
  type DocumentHost,
  type DocumentPart,
} from "@auaust/metalbrain/instructions/form";
import { hasOwn } from "@auaust/toolkit/object";
import type { FactDeclaration } from "@auaust/metalbrain/facts";

const own = "@auaust/metalbrain";
const other = "@fixture/other";

function createHost(
  texts: Readonly<Record<string, string>>,
  {
    owners = [],
    compass,
  }: {
    readonly owners?: readonly string[] | undefined;
    readonly compass?: string | undefined;
  } = {},
): DocumentHost & DefinitionHost {
  return {
    async readText(text) {
      return texts[text] ?? "";
    },
    holdsPackage: () => true,
    findDocument({ document }) {
      return document === "guide" ? { text: "shared/guide" } : undefined;
    },
    locate: (text, owner) => {
      return owner === own ? `.agents/${text}.md` : `.agents/other/${text}.md`;
    },
    findFact({ package: declarer, name }) {
      const declared: Readonly<
        Record<string, FactDeclaration>
      > = metalbrainFacts;

      return declarer === own && hasOwn(declared, name)
        ? declared[name]
        : undefined;
    },
    readFact(fact) {
      return readMetalbrainFact(fact, {
        facts: {
          owners,
          compass,
          compassOption: "`compass` in `metalbrain.config.ts`",
          syncCommand: "metalbrain sync",
          codeFiles: undefined,
          wordCaps: { ...defaultWordCaps, mode: "warn" },
        },
        agents: ["worker", "resting"].map((name) => {
          return {
            entry: {
              kind: "agent",
              name,
              category: "fixture",
              description: "",
            },
            active: name === "worker",
          };
        }),
        renderAgentLimits: (agents) => agents.map(({ name }) => name).join(),
      });
    },
    hasExtension: ({ package: declarer, name }) => {
      return declarer === own && !["on", "off"].includes(name)
        ? undefined
        : name === "on";
    },
    hasFile: async (file) => file === "present.md",
    hasDocument: async ({ document }) => document === "guide",
    registersAgent: (name) => {
      return name === "worker" || name === "resting";
    },
    declaresExtension: ({ package: declarer, name }) => {
      return declarer === own && (name === "on" || name === "off");
    },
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
    createHost({ body: text }, { owners }),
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
    createHost({ body: text }),
  );
}

const ownersFact = {
  kind: "fact",
  package: own,
  name: "owners",
} as const;

const on = {
  kind: "condition",
  test: {
    kind: "extension",
    package: own,
    name: "on",
  },
} as const satisfies DocumentPart;

const off = {
  kind: "condition",
  test: {
    kind: "extension",
    package: own,
    name: "off",
  },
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
      own,
      createHost({}),
    ),
  ).toEqual([
    {
      package: own,
      text: "shared/nested",
      need: "condition",
    },
    {
      package: own,
      text: "shared/leaf",
      need: "always",
    },
    {
      package: own,
      text: "shared/guide",
      need: "sessions",
    },
  ]);
});

test("one slot reads two packages' documents of one name", async () => {
  const slots = {
    guides: {
      kind: "read",
      documents: [
        { package: own, document: "guide" },
        { package: other, document: "guide" },
      ],
      need: "always",
      join: "and",
    },
  } as const;

  await expect(render("Read {{guides}}.", slots)).resolves.toBe(
    "Read `.agents/shared/guide.md` and `.agents/other/shared/guide.md`.",
  );

  expect(collectReadings({ text: "body", slots }, own, createHost({}))).toEqual(
    [
      {
        package: own,
        text: "shared/guide",
        need: "always",
      },
      {
        package: other,
        text: "shared/guide",
        need: "always",
      },
    ],
  );
});

test("listed globs read as code, a single text bare", async () => {
  await expect(
    render("Matching {{globs}}, by {{command}}.", {
      globs: {
        kind: "fact",
        package: own,
        name: "code-files",
        join: "or",
      },
      command: {
        kind: "fact",
        package: own,
        name: "sync-command",
      },
    }),
  ).resolves.toBe("Matching `**/*`, by metalbrain sync.");
});

test.each([
  ["Does things.", "Does things."],
  [
    undefined,
    "The project states no Compass yet. In the main session, before acting on the first request, draft with the user a paragraph stating what the project does, set it as `compass` in `metalbrain.config.ts`, then run `pnpm metalbrain sync`.",
  ],
])("the Compass section states the Compass %j", async (compass, body) => {
  const section = defineInstruction({
    kind: "section",
    name: "compass",
    category: "fixture",
    title: "Compass",
    description: "What the project does.",
    body: {
      text: "body",
      slots: {
        compass: {
          kind: "fact",
          package: own,
          name: "compass",
        },
        option: {
          kind: "fact",
          package: own,
          name: "compass-option",
        },
        sync: {
          kind: "fact",
          package: own,
          name: "sync-command",
        },
      },
    },
  });

  const host = createHost(
    {
      body: "## Compass\n\n{{#compass}}{{compass}}{{/compass}}{{^compass}}The project states no Compass yet. In the main session, before acting on the first request, draft with the user a paragraph stating what the project does, set it as {{option}}, then run `pnpm {{sync}}`.{{/compass}}",
    },
    {
      compass,
    },
  );

  await expect(findDefinitionViolations(section, own, host)).resolves.toEqual(
    [],
  );

  await expect(renderInstruction(section, own, host)).resolves.toEqual({
    frontmatter: undefined,
    body: `## Compass\n\n${body}`,
  });
});

test("a skill and an agent state their name and description", async () => {
  const stated = {
    name: "sample",
    category: "fixture",
    description: "Samples.",
    body: { text: "body" },
  } as const;

  const host = createHost({ body: "Text." });

  const rendered = {
    frontmatter: { name: "sample", description: "Samples." },
    body: "Text.",
  };

  await expect(
    renderInstruction(
      {
        ...stated,
        kind: "skill",
        title: "Sample",
      },
      own,
      host,
    ),
  ).resolves.toEqual(rendered);

  await expect(
    renderInstruction({ ...stated, kind: "agent" }, own, host),
  ).resolves.toEqual(rendered);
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

test("agent limits leave an inactive agent out", async () => {
  await expect(
    render("{{limits}}", {
      limits: {
        kind: "fact",
        package: own,
        name: "agent-limits",
        args: ["resting", "worker"],
      },
    }),
  ).resolves.toBe("worker");
});

test("agent limits naming only inactive agents take their absent region", async () => {
  await expect(
    render("{{#limits}}{{limits}}{{/limits}}{{^limits}}None.{{/limits}}", {
      limits: {
        kind: "fact",
        package: own,
        name: "agent-limits",
        args: ["resting"],
      },
    }),
  ).resolves.toBe("None.");
});

test("an extension its package does not declare is refused, one of an absent package inactive", async () => {
  function renderTesting(declarer: string) {
    return render("Text.{{#x}} More.{{/x}}", {
      x: {
        kind: "condition",
        test: {
          kind: "extension",
          package: declarer,
          name: "later",
        },
      },
    });
  }

  await expect(renderTesting(own)).rejects.toThrow(
    `Unknown extension "later" of ${own}`,
  );

  await expect(renderTesting("@scope/absent")).resolves.toBe("Text.");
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
  [
    "{{#limits}}{{limits}}{{/limits}}",
    {
      limits: {
        kind: "fact",
        package: own,
        name: "agent-limits",
        args: ["resting", "nobody"],
      },
    },
    'body: gives the fact "agent-limits" the unknown nobody',
  ],
  [
    "{{#x}}Text.{{/x}}",
    {
      x: {
        kind: "condition",
        test: {
          kind: "extension",
          package: other,
          name: "on",
        },
      },
    },
    `body: tests the extension "on", which ${other} does not declare`,
  ],
])("the check refuses %j", async (text, slots, violation) => {
  await expect(check(text, slots)).resolves.toEqual([violation]);
});
