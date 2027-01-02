import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { format } from "prettier";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { program } from "@auaust/extendo";
import { runProgram } from "@auaust/extendo/engine";
import { isString } from "@auaust/toolkit";
import { max } from "@auaust/toolkit/math";

import { workflowTimeout } from "#tests/constants.ts";
import { citeAnything } from "#tests/doubles/citeAnything.ts";
import { createTestReporter } from "#tests/doubles/createTestReporter.ts";
import { mockCwd } from "#tests/doubles/mockCwd.ts";
import { answerReferences } from "#tests/helpers/answerReferences.ts";
import { bindMetalbrain } from "#tests/helpers/bindMetalbrain.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { loadOwnSource } from "#tests/helpers/loadOwnSource.ts";
import { externalWritePrefix } from "#tools/planning/contract/constants";
import { renderExternalWriteMarker } from "#tools/planning/contract/utils/renderExternalWriteMarker.ts";
import { checkIssues } from "#tools/planning/drafts/operations/checkIssues.ts";
import { claimIssues } from "#tools/planning/drafts/operations/claimIssues.ts";
import { publishIssues } from "#tools/planning/drafts/operations/publishIssues.ts";
import { releaseIssues } from "#tools/planning/drafts/operations/releaseIssues.ts";
import { readIssue } from "#tools/planning/reads/operations/readIssue.ts";
import { loadPlanningHost } from "#workflows/commands";

const metalbrain = bindMetalbrain();

// @debt fixed budget for cold module loading and whole-project work under machine load
vi.setConfig({ testTimeout: workflowTimeout });

type MockRepository = "app" | "toolkit";

interface MockIssue {
  repository: MockRepository;
  number: number;
  title: string;
  body: string;
  type: string;
  state: "open" | "closed";
  labels: string[];
  fields: Map<string, string | string[]>;
  subIssues: number[];
  toolkitSubIssues: number[];
  blockedBy: number[];
  comments: MockComment[];
}

interface MockComment {
  id: number;
  body: string;
}

function entity(id: number, name: string) {
  return {
    id,
    nodeId: `N${id}`,
    name,
    description: null,
  };
}

function type(id: number, name: string, pinnedFields: readonly string[]) {
  return {
    ...entity(id, name),
    nodeId: `T-${name}`,
    enabled: true,
    pinnedFields,
  };
}

function option(name: string) {
  return {
    id: 0,
    name,
    description: null,
  };
}

const fieldNames = new Map([
  [21, "Blockers"],
  [22, "Nature"],
  [23, "Defect"],
]);

const snapshot = {
  repositories: {
    app: {
      repository: "AUAUST/app",
      id: 3,
      nodeId: "R",
      labels: [],
    },
    toolkit: {
      repository: "AUAUST/toolkit",
      id: 5,
      nodeId: "R2",
      labels: [],
    },
  },
  organizations: {
    AUAUST: {
      types: [
        type(1, "Plan", ["Blockers"]),
        type(2, "Segment", ["Blockers"]),
        type(3, "Task", ["Blockers", "Nature"]),
        type(4, "Problem", ["Blockers", "Defect"]),
        type(5, "Idea", ["Blockers", "Nature"]),
      ],
      fields: [
        {
          ...entity(21, "Blockers"),
          dataType: "multi_select",
          options: [option("Drafting"), option("Delayed")],
        },
        {
          ...entity(22, "Nature"),
          dataType: "single_select",
          options: [option("Feature"), option("Chore")],
        },
        {
          ...entity(23, "Defect"),
          dataType: "single_select",
          options: [option("Bug")],
        },
      ],
    },
  },
};

const toolkitLabel = {
  id: 7,
  node_id: "L7",
  name: "Tooling",
  description: null,
  color: "f1f3f6",
};

const planBody = `## Compass

g

## Roadmap

1. #11: the segment · [Compass](#compass), done
   - #13
2. #12: the task

## Decisions

- d

## Done when

- d`;

const taskBody = `#10 · Compass: the extra

## Context

c

## Done when

- Done.

## Tests

- t → passes`;

const foreignTests = "\n\n## Tests\n\n- t → passes";

const segmentDoneWhen = "## Done when\n\n- The later items can start.";

const stepDraft = `---\ntitle: Step\ntype: Task\nNature: Feature\n---\n\n${taskBody.replace("#10 · Compass: the extra", "Compass: the step")}\n`;

const parentDraft = `---\ntitle: Parent\ntype: Task\nNature: Feature\nsubIssues: ["#{new-group}"]\n---\n\n${taskBody.replace("#10 · Compass: the extra\n\n", "").replace(/\n+## Tests[^]*$/, "")}\n`;

const groupDraft = `---\ntitle: Group\ntype: Segment\nsubIssues: ["#{new-step}"]\n---\n\nCompass: the group\n\n${segmentDoneWhen}\n`;

let issues: Map<number, MockIssue>;
let toolkitIssues: Map<number, MockIssue>;
let requests: string[];
let links: Record<string, unknown>[];
let failing: string | undefined;
let failures: number;
let commentIds: number;
let visibilities: Record<MockRepository, "private" | "public">;

function createIssue(number: number, values: Partial<MockIssue>): MockIssue {
  const type = values.type ?? "Task";

  return {
    repository: "app",
    number,
    title: `Issue ${number}`,
    body: taskBody,
    type,
    state: "open",
    labels: [],
    fields: new Map(type === "Task" ? [["Nature", "Feature"]] : []),
    subIssues: [],
    toolkitSubIssues: [],
    blockedBy: [],
    comments: [],
    ...values,
  };
}

function store(repository: MockRepository) {
  return repository === "app" ? issues : toolkitIssues;
}

function findIssue(number: number, repository: MockRepository = "app") {
  const issue = store(repository).get(number);

  if (issue === undefined) {
    throw new Error(`no mock issue ${repository}#${number}`);
  }

  return issue;
}

function findParent(issue: MockIssue) {
  return [...issues.values()].find((candidate) => {
    return (
      issue.repository === "app"
        ? candidate.subIssues
        : candidate.toolkitSubIssues
    ).includes(issue.number);
  });
}

function renderIssue(issue: MockIssue) {
  const parent = findParent(issue);

  return {
    id: (issue.repository === "app" ? 1000 : 2000) + issue.number,
    node_id: `${issue.repository === "app" ? "I" : "J"}${issue.number}`,
    number: issue.number,
    repository_url: `https://api.github.com/repos/AUAUST/${issue.repository}`,
    title: issue.title,
    body: issue.body,
    state: issue.state,
    state_reason: null,
    type: {
      name: issue.type,
    },
    labels: issue.labels.map((name) => {
      return { name };
    }),
    parent_issue_url: parent === undefined
      ? null
      : `https://api.github.com/repos/AUAUST/${parent.repository}/issues/${parent.number}`,
    comments: issue.comments.length,
    sub_issues_summary: {
      total: issue.subIssues.length + issue.toolkitSubIssues.length,
    },
    issue_dependencies_summary: {
      total_blocked_by: issue.blockedBy.length,
    },
    issue_field_values: renderFields(issue),
  };
}

function renderFields(issue: MockIssue) {
  return [...issue.fields].map(([name, value]) => {
    return isString(value)
      ? {
          issue_field_name: name,
          value: 1,
          single_select_option: { name: value },
        }
      : {
          issue_field_name: name,
          value: null,
          multi_select_options: value.map((entry) => {
            return { name: entry };
          }),
        };
  });
}

function renderComment({ id, body }: MockComment) {
  return {
    id,
    user: { login: "ana" },
    created_at: "2026-12-02T10:00:00Z",
    body,
  };
}

function respond(data: unknown, status = 200) {
  return new Response(data === undefined ? null : JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function readBody(init: RequestInit): Record<string, unknown> {
  return isString(init.body) ? JSON.parse(init.body) : {};
}

function toNumber(id: unknown) {
  return Number(id) - 1000;
}

function routeGraphql(body: Record<string, unknown>) {
  const variables = body.variables as Record<string, string>;

  const references = answerReferences(
    { query: String(body.query), variables },
    (repository, number) => {
      return store(repository === "AUAUST/toolkit" ? "toolkit" : "app").has(
        number,
      );
    },
  );

  if (references !== undefined) {
    return respond(references);
  }

  findIssue(
    Number(variables.issueId?.slice(1)),
    variables.issueId?.startsWith("J") ? "toolkit" : "app",
  ).type = (
    variables.issueTypeId?.slice(2) ?? ""
  );

  return respond({
    data: {},
  });
}

function route(method: string, path: string, body: Record<string, unknown>) {
  if (method === "POST" && path === "/graphql") {
    return routeGraphql(body);
  }

  const edited = /^\/repos\/AUAUST\/(?:app|toolkit)\/issues\/comments\/(\d+)$/.exec(
    path,
  )?.[1];

  if (method === "PATCH" && edited !== undefined) {
    const comment = [...issues.values(), ...toolkitIssues.values()]
      .flatMap(({ comments }) => comments)
      .find(({ id }) => id === Number(edited));

    if (comment === undefined) {
      return respond({ message: "Not Found" }, 404);
    }

    comment.body = String(body.body);

    return respond(renderComment(comment));
  }

  const created = /^\/repos\/AUAUST\/(app|toolkit)\/issues$/.exec(path)?.[1];

  if (method === "POST" && created !== undefined) {
    const repository = created as MockRepository;

    const number = max(0, ...store(repository).keys()) + 1;

    const issue = createIssue(number, {
      repository,
      title: String(body.title),
      type: String(body.type),
      body: "",
    });

    store(repository).set(number, issue);

    return respond(renderIssue(issue), 201);
  }

  const [
    ,
    repository = "app",
    number = "",
    rest = "",
  ] = /^\/repos\/AUAUST\/(app|toolkit)\/issues\/(\d+)(.*)$/.exec(path) ?? [];

  const issue = findIssue(Number(number), repository as MockRepository);

  switch (`${method} ${rest.replace(/\/\d+$/, "/:id")}`) {
    case "GET ": {
      return respond(renderIssue(issue));
    }

    case "PATCH ": {
      issue.title = String(body.title);
      issue.body = String(body.body);

      issue.labels = (body.labels as string[] | undefined) ?? issue.labels;

      issue.state = (
        (body.state as MockIssue["state"] | undefined) ?? issue.state
      );

      return respond(renderIssue(issue));
    }

    case "GET /comments": {
      return respond(issue.comments.map(renderComment));
    }

    case "POST /comments": {
      commentIds += 1;

      const comment = { id: commentIds, body: String(body.body) };

      issue.comments.push(comment);

      return respond(renderComment(comment), 201);
    }

    case "GET /issue-field-values": {
      return respond(renderFields(issue));
    }

    case "POST /issue-field-values": {
      for (const { field_id, value } of body.issue_field_values as {
        field_id: number;
        value: string | string[];
      }[]) {
        issue.fields.set(fieldNames.get(field_id) ?? "", value);
      }

      return respond([]);
    }

    case "DELETE /issue-field-values/:id": {
      issue.fields.delete(fieldNames.get(Number(rest.split("/").at(-1))) ?? "");

      return respond(undefined, 204);
    }

    case "GET /sub_issues": {
      return respond([
        ...issue.subIssues.map((child) => renderIssue(findIssue(child))),
        ...issue.toolkitSubIssues.map((child) => {
          return renderIssue(findIssue(child, "toolkit"));
        }),
      ]);
    }

    case "POST /sub_issues": {
      links.push(body);

      const child = Number(body.sub_issue_id);

      if (child > 2000) {
        issue.toolkitSubIssues.push(child - 2000);
      } else {
        issue.subIssues.push(toNumber(child));
      }

      return respond(renderIssue(issue), 201);
    }

    case "DELETE /sub_issue": {
      const child = toNumber(body.sub_issue_id);

      issue.subIssues = issue.subIssues.filter((entry) => entry !== child);

      return respond(renderIssue(issue));
    }

    case "PATCH /sub_issues/priority": {
      const child = toNumber(body.sub_issue_id);

      issue.subIssues = issue.subIssues.filter((entry) => entry !== child);

      const index = body.after_id === undefined
        ? issue.subIssues.indexOf(toNumber(body.before_id))
        : issue.subIssues.indexOf(toNumber(body.after_id)) + 1;

      issue.subIssues.splice(index, 0, child);

      return respond(renderIssue(issue));
    }

    case "GET /parent": {
      const parent = findParent(issue);

      return parent === undefined
        ? respond({ message: "Not Found" }, 404)
        : respond(renderIssue(parent));
    }

    case "POST /dependencies/blocked_by": {
      return respond(renderIssue(issue), 201);
    }

    case "GET /dependencies/blocked_by": {
      return respond(
        issue.blockedBy.map((blocker) => {
          return renderIssue(findIssue(blocker));
        }),
      );
    }

    default: {
      throw new Error(`no mock route ${method} ${path}`);
    }
  }
}

beforeEach(() => {
  vi.stubEnv("GH_TOKEN", "t");

  requests = [];
  links = [];
  failing = undefined;
  failures = Infinity;
  commentIds = 0;
  visibilities = { app: "private", toolkit: "private" };

  issues = new Map([
    [
      10,
      createIssue(10, {
        type: "Plan",
        body: planBody,
        subIssues: [11, 12],
      }),
    ],
    [
      11,
      createIssue(11, {
        type: "Segment",
        body: `#10 · Compass: the segment\n\n${segmentDoneWhen}`,
        subIssues: [13],
      }),
    ],
    [12, createIssue(12, {})],
    [13, createIssue(13, {})],
  ]);

  toolkitIssues = new Map([
    [
      45,
      createIssue(45, {
        repository: "toolkit",
        body: taskBody.replace("#10 · ", ""),
      }),
    ],
  ]);

  vi.stubGlobal(
    "fetch",
    vi.fn((url: string, init: RequestInit) => {
      const { pathname } = new URL(url);

      const method = init.method ?? "GET";

      const request = `${method} ${pathname}`;

      requests.push(request);

      if (request === failing && failures > 0) {
        failures -= 1;

        return Promise.resolve(respond({ message: "Server Error" }, 500));
      }

      return Promise.resolve(
        request === "GET /repos/AUAUST/toolkit/labels"
          ? respond([toolkitLabel])
          : route(method, pathname, readBody(init)),
      );
    }),
  );
});

afterEach(() => {
  vi.useRealTimers();

  vi.unstubAllEnvs();

  vi.unstubAllGlobals();
});

function skipRetryDelays() {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });

  vi.setTimerTickMode("nextTimerAsync");
}

function renderConfig(name = "app", host = "{}") {
  return `export default { github: { repository: "AUAUST/${name}", repositories: { app: { repository: "AUAUST/app", visibility: "${visibilities.app}" }, toolkit: { repository: "AUAUST/toolkit", visibility: "${visibilities.toolkit}" } } }, host: ${host} };`;
}

function createProject(files: Record<string, string> = {}) {
  return createTemporaryProject({
    "package.json": JSON.stringify({
      name: "@auaust/app",
      type: "module",
    }),
    ".config/metalbrain.mjs": renderConfig(),
    ".config/metalbrain/github.json": JSON.stringify(snapshot),
    ...files,
  }).root;
}

function read(root: string, file: string) {
  return readFileSync(join(root, ".ai/issues", file), "utf-8");
}

function listIssueFiles(root: string, files: readonly string[]) {
  return files.filter((file) => existsSync(join(root, ".ai/issues", file)));
}

function listWrites() {
  return requests.filter((request) => !request.startsWith("GET"));
}

function withResplit(draft: string, reason: string) {
  return draft.replace(/^---\n/, () => `---\nresplit: ${reason}\n`);
}

async function loadHost(root: string) {
  return loadPlanningHost(await loadOwnSource(root));
}

async function claimEdited(
  stems: readonly string[],
  stem: string,
  from: string,
  to: string,
  resplit?: string,
) {
  const root = createProject();

  const host = await loadHost(root);

  await claimIssues(host, stems);

  const draft = read(root, `${stem}.draft.md`).replace(from, () => to);

  await host.workspace.filesystem.write(
    `.ai/issues/${stem}.draft.md`,
    resplit === undefined ? draft : withResplit(draft, resplit),
  );

  await host.settler.settle();

  return { root, host };
}

const extraDraft = `---
title: Extra
type: Task
Nature: Feature
---

${taskBody.replace("#10 · ", "")}
`;

async function claimPlanWithExtra(root: string, resplit?: string) {
  const host = await loadHost(root);

  const { filesystem } = host.workspace;

  await claimIssues(host, ["10"]);

  const draft = read(root, "10.draft.md");

  const edited = draft.replace(
    '  - ref: "#12"',
    '  - ref: "#{new-extra}"\n    gist: the extra\n    sections: []\n  - ref: "#12"',
  );

  await filesystem.write(
    ".ai/issues/10.draft.md",
    resplit === undefined ? edited : withResplit(edited, resplit),
  );

  await filesystem.write(".ai/issues/new-extra.draft.md", extraDraft);

  await host.settler.settle();
}

function createFormattedProject() {
  const prettier = JSON.stringify(import.meta.resolve("prettier"));

  return createProject({
    ".config/metalbrain.mjs": renderConfig(
      "app",
      `{ format: async (content, filepath) => (await import(${prettier})).format(content, { filepath }) }`,
    ),
  });
}

const tableBody = taskBody.replace(
  "\n\nc\n",
  "\n\n| Name | Value |\n|---|---|\n| a | b |\n",
);

async function claimTable(root: string, remote: string | undefined) {
  findIssue(13).body = tableBody;

  const host = await loadHost(root);

  const { filesystem } = host.workspace;

  await claimIssues(host, ["13"]);

  await filesystem.write(
    ".ai/issues/13.md",
    await format(read(root, "13.md"), { parser: "markdown" }),
  );

  await filesystem.write(
    ".ai/issues/13.draft.md",
    read(root, "13.draft.md").replace("- Done.", "- Done more."),
  );

  await host.settler.settle();

  if (remote !== undefined) {
    findIssue(13).body = tableBody.replace("- t", () => remote);
  }

  return publishIssues(await loadHost(root), citeAnything, ["13"]);
}

async function runIssue(root: string, ...argv: readonly string[]) {
  mockCwd(root);

  const reporter = createTestReporter();

  await runProgram(program({ root: metalbrain }), {
    output: reporter.output,
    argv: ["node", "metalbrain", "planning", "issue", ...argv],
  });

  const code = process.exitCode;

  process.exitCode = undefined;

  const lines = reporter.messages.map(({ text }) => text);

  if (code !== undefined && code !== 0) {
    throw new Error(lines.join("\n"));
  }

  return lines.filter((line) => !line.startsWith("synced: "));
}

describe("claimIssues and publishIssues", () => {
  test("keeps the first draft of a claim, formatted, when the second fails", async () => {
    const root = createFormattedProject();

    findIssue(13).body = tableBody;

    failing = "GET /repos/AUAUST/app/issues/10";

    skipRetryDelays();

    await expect(
      claimIssues(await loadHost(root), ["13", "10"]),
    ).rejects.toThrow("Server Error");

    expect(read(root, "13.draft.md")).toContain("| ---- | ----- |");

    expect(listIssueFiles(root, ["10.md", "10.draft.md"])).toEqual([]);
  });

  test("claims every issue named past a field-value write failing once", async () => {
    const root = createProject();

    skipRetryDelays();

    failing = "POST /repos/AUAUST/app/issues/12/issue-field-values";
    failures = 1;

    await claimIssues(await loadHost(root), ["13", "12", "11"]);

    expect(
      listIssueFiles(root, ["13.draft.md", "12.draft.md", "11.draft.md"]),
    ).toHaveLength(3);

    expect(requests.filter((request) => request === failing)).toHaveLength(2);
  });

  test("claims a Plan's roadmap into subIssues and publishes it back unchanged", async () => {
    const root = createProject();

    await claimIssues(await loadHost(root), ["10"]);

    expect(read(root, "10.md")).toBe(`---
title: Issue 10
type: Plan
labels: []
Blockers: []
subIssues:
  - ref: "#11"
    gist: the segment
    sections:
      - Compass
      - done
  - ref: "#12"
    gist: the task
    sections: []
blockedBy: []
state: open
---

${planBody}
`);

    const draft = read(root, "10.draft.md");

    expect(draft).toContain(`subIssues:
  - ref: "#11"
    gist: the segment
    sections:
      - Compass
      - done
  - ref: "#12"
    gist: the task
    sections: []`);

    expect(draft).not.toContain("## Roadmap");

    expect(findIssue(10).fields.get("Blockers")).toEqual(["Drafting"]);

    const {
      lines,
      passed,
    } = await publishIssues(await loadHost(root), citeAnything, ["10"]);

    expect({ lines, passed }).toEqual({
      lines: ["10: published as #10"],
      passed: true,
    });

    expect(findIssue(10).body).toBe(planBody);

    expect(findIssue(10).fields.has("Blockers")).toBe(false);

    expect(listIssueFiles(root, ["10.md", "10.draft.md"])).toEqual([]);
  });

  test("creates a new Task listed in a claimed Plan at its position without a resplit reason and deletes all four files", async () => {
    const root = createProject();

    await claimPlanWithExtra(root);

    requests = [];

    const { lines, passed } = await publishIssues(
      await loadHost(root),
      citeAnything,
      ["10", "new-extra"],
    );

    expect(passed).toBe(true);

    expect(lines.slice(-2)).toEqual([
      "10: published as #10",
      "new-extra: published as #14",
    ]);

    expect(requests).not.toContain("POST /graphql");

    expect(findIssue(10).subIssues).toEqual([11, 14, 12]);

    expect(findIssue(10).body).toContain("2. #14: the extra\n3. #12: the task");

    expect(findIssue(10).body).not.toContain("## Re-split log");

    expect(findIssue(14)).toMatchObject({
      title: "Extra",
      type: "Task",
      body: taskBody,
      fields: new Map([["Nature", "Feature"]]),
    });

    expect(
      listIssueFiles(root, [
        "10.md",
        "10.draft.md",
        "14.md",
        "14.draft.md",
        "new-extra.draft.md",
      ]),
    ).toEqual([]);
  });

  async function claimIdeaAsProblem(root: string) {
    const host = await loadHost(root);

    issues.set(
      20,
      createIssue(20, {
        type: "Idea",
        body: "## Context\n\nc",
      }),
    );

    await claimIssues(host, ["20"]);

    await host.workspace.filesystem.write(
      ".ai/issues/20.draft.md",
      read(root, "20.draft.md")
        .replace("type: Idea", "type: Problem\nDefect: Bug")
        .replace(/^Nature:.*\n/m, ""),
    );

    await host.settler.settle();

    return host;
  }

  test("publishes a claimed Idea retyped to a Problem with the new type's fields only", async () => {
    const host = await claimIdeaAsProblem(createProject());

    requests = [];

    const { lines, passed } = await publishIssues(host, citeAnything, ["20"]);

    expect(passed).toBe(true);

    expect(lines).toContain("20: published as #20");

    expect(requests).toContain("POST /graphql");

    expect(findIssue(20).type).toBe("Problem");

    expect(findIssue(20).fields.get("Defect")).toBe("Bug");
  });

  test("keeps a key the draft removed when GitHub changed it since the claim", async () => {
    const host = await claimIdeaAsProblem(createProject());

    findIssue(20).fields.set("Nature", "Feature");

    await expect(publishIssues(host, citeAnything, ["20"])).rejects.toThrow(
      /"Nature" is not a key of a Problem manifest/,
    );
  });

  test.each([
    ["2. y, because p.\n3. z, because p.", "2. z, because p.", 2],
    ["3. z, because p.", "", 3],
    ["2. y, because p.", "2. ~~Merged into 1~~", undefined],
  ])(
    "publishes a removed published entry only with its note: %j to %j",
    async (from, to, lost) => {
      const root = createProject();

      const host = await loadHost(root);

      const entries = "1. x, because p.\n2. y, because p.\n3. z, because p.";

      const issue = findIssue(10);

      issue.body = issue.body.replace(
        "## Done when",
        () => `## Decisions\n\n${entries}\n\n## Done when`,
      );

      await claimIssues(host, ["10"]);

      await host.workspace.filesystem.write(
        ".ai/issues/10.draft.md",
        read(root, "10.draft.md").replace(from, () => to),
      );

      await host.settler.settle();

      const { lines, passed } = await publishIssues(host, citeAnything, ["10"]);

      expect(passed).toBe(lost === undefined);

      if (lost === undefined) {
        expect(issue.body).toContain("2. ~~Merged into 1~~\n3. z");
      } else {
        expect(lines).toEqual([
          expect.stringContaining(
            `10: **Decisions** lost its published entry ${lost}:`,
          ),
        ]);
      }
    },
  );

  test("stops naming the issue and the key changed both in the draft and on GitHub", async () => {
    const {
      host,
    } = await claimEdited(["10"], "10", "title: Issue 10", "title: Local");

    findIssue(10).title = "Remote";

    requests = [];

    const { lines, passed } = await publishIssues(host, citeAnything, ["10"]);

    expect(passed).toBe(false);

    expect(lines).toEqual([
      expect.stringMatching(
        /^10: `title` changed both in the draft and on GitHub since the claim/,
      ),
    ]);

    expect(listWrites()).toEqual([]);
  });

  async function claimTaskWithoutChild(resplit?: string) {
    issues.set(12, { ...findIssue(12), subIssues: [20] });

    issues.set(
      20,
      createIssue(20, { body: taskBody.replace("#10 · ", "#10 › #12 · ") }),
    );

    const { root, host } = await claimEdited(
      ["12", "20"],
      "12",
      'subIssues:\n  - "#20"',
      "subIssues: []",
      resplit,
    );

    await host.workspace.filesystem.write(
      ".ai/issues/20.draft.md",
      read(root, "20.draft.md").replace("Compass: the extra\n\n", ""),
    );

    await host.settler.settle();

    requests = [];

    return publishIssues(await loadHost(root), citeAnything, ["12", "20"]);
  }

  test("fails a claimed issue removing a published child without a resplit reason before any write", async () => {
    const { lines, passed } = await claimTaskWithoutChild();

    expect({ lines, passed }).toEqual({
      lines: [
        "12: removes a published child from its `subIssues` without a reason: set `resplit:` to why, which publish logs in the Plan's `Re-split log` comment",
      ],
      passed: false,
    });

    expect(listWrites()).toEqual([]);
  });

  test("fails a resplit reason on a claimed issue only gaining a new child before any write", async () => {
    const root = createProject();

    await claimPlanWithExtra(root, "the extra splits off the task");

    requests = [];

    const { lines, passed } = await publishIssues(
      await loadHost(root),
      citeAnything,
      ["10", "new-extra"],
    );

    expect({ lines, passed }).toEqual({
      lines: [
        "10: sets `resplit` but neither removes a published child from its `subIssues` nor moves the published issue to another parent: remove it",
      ],
      passed: false,
    });

    expect(listWrites()).toEqual([]);
  });

  test("adds a re-split to a Plan outside the set in its one re-split log comment across publishes", async () => {
    const first = await claimTaskWithoutChild("the step folds into the task");

    expect(first).toMatchObject({ passed: true });

    expect(findIssue(12).subIssues).toEqual([]);

    expect(findIssue(10).body).toBe(planBody);

    const second = await claimTaskWithoutChild("the step folds again");

    expect(second).toMatchObject({ passed: true });

    expect(findIssue(10).comments).toEqual([
      {
        id: 1,
        body: expect.stringMatching(
          /^Re-split log\n\n- \d{4}-\d{2}-\d{2} · #12: the step folds into the task\n- \d{4}-\d{2}-\d{2} · #12: the step folds again$/,
        ),
      },
    ]);
  });

  async function claimMovedChild() {
    issues.set(12, { ...findIssue(12), subIssues: [20] });

    issues.set(
      20,
      createIssue(20, { body: taskBody.replace("#10 · ", "#10 › #12 · ") }),
    );

    const root = createProject();

    const lines = await runIssue(
      root,
      "update",
      "20",
      "--parent",
      "13",
      "--why",
      "fits 13",
    );

    expect(lines.at(-1)).toBe("Publish 12,13,20 together");

    return { root, host: await loadHost(root) };
  }

  test("publishes what moving an issue holding another readied", async () => {
    issues.set(12, { ...findIssue(12), subIssues: [20] });

    issues.set(
      20,
      createIssue(20, { body: taskBody.replace("#10 · ", "#10 › #12 · ") }),
    );

    const root = createProject();

    const lines = await runIssue(
      root,
      "update",
      "12",
      "--parent",
      "13",
      "--why",
      "fits 13",
    );

    expect(lines.at(-1)).toBe("Publish 10,13,12,20 together");

    expect(
      await publishIssues(await loadHost(root), citeAnything, [
        "10",
        "13",
        "12",
        "20",
      ]),
    ).toMatchObject({ passed: true });

    expect(findIssue(20).body).toContain("#10 › #11 › #13 › #12 · ");
  });

  test("logs a re-split once when publish fails at, then after, detaching the sub-issue, then refuses its reason as logged", async () => {
    const { root, host } = await claimMovedChild();

    skipRetryDelays();

    failing = "DELETE /repos/AUAUST/app/issues/12/sub_issue";

    await expect(
      publishIssues(host, citeAnything, ["12", "13", "20"]),
    ).rejects.toThrow("500");

    expect(findIssue(12).subIssues).toEqual([20]);

    failing = "POST /repos/AUAUST/app/issues/13/sub_issues";

    await expect(
      publishIssues(await loadHost(root), citeAnything, ["12", "13", "20"]),
    ).rejects.toThrow("500");

    expect(findIssue(12).subIssues).toEqual([]);

    expect(findIssue(10).comments).toEqual([
      {
        id: 1,
        body: expect.stringMatching(
          /^Re-split log\n\n- \d{4}-\d{2}-\d{2} · #12, #20: fits 13$/,
        ),
      },
    ]);

    failing = undefined;

    requests = [];

    await expect(
      publishIssues(await loadHost(root), citeAnything, ["12", "13", "20"]),
    ).resolves.toEqual({
      lines: ["12", "20"].map((stem) => {
        return `${stem}: sets \`resplit\` but its re-split is done and this reason already logged in the Plan's \`Re-split log\` comment: remove it`;
      }),
      passed: false,
    });

    expect(listWrites()).toEqual([]);
  });

  test("writes no log comment when publish fails before any write", async () => {
    const comment = {
      id: 7,
      body: "Re-split log\n\n- 2026-11-01 · #11: earlier",
    };

    findIssue(10).comments.push(comment);

    const { passed } = await claimTaskWithoutChild();

    expect(passed).toBe(false);

    expect(findIssue(10).comments).toEqual([comment]);

    expect(
      requests.filter((request) => {
        return /^(?:POST|PATCH) .*\/comments/.test(request);
      }),
    ).toEqual([]);
  });

  test("moves a republished Plan's Re-split log section into its re-split log comment", async () => {
    const legacy = "- 2026-11-01 · #11: earlier";

    findIssue(10).body = planBody.replace(
      "\n\n## Done when",
      () => `\n\n## Re-split log\n\n${legacy}\n\n## Done when`,
    );

    findIssue(10).comments.push({
      id: 7,
      body: "Re-split log\n\n- 2026-11-20 · #12: later",
    });

    const root = createProject();

    const check = await checkIssues(
      await loadHost(root),
      citeAnything,
      ["10"],
      "worker",
    );

    expect(check).toMatchObject({ passed: true });

    await claimIssues(await loadHost(root), ["10"]);

    expect(read(root, "10.draft.md")).not.toContain("Re-split log");

    const {
      passed,
    } = await publishIssues(await loadHost(root), citeAnything, ["10"]);

    expect(passed).toBe(true);

    expect(findIssue(10).body).toBe(planBody);

    expect(findIssue(10).comments).toEqual([
      {
        id: 7,
        body: `Re-split log\n\n- 2026-11-20 · #12: later\n${legacy}`,
      },
    ]);
  });

  test("fails a set changing a Segment's subIssues without its Plan before any request", async () => {
    const root = createProject({
      ".ai/issues/new-group.draft.md": `---
title: Group
type: Segment
subIssues: ["#13"]
---

Compass: the group

${segmentDoneWhen}
`,
    });

    const {
      lines,
      passed,
    } = await publishIssues(await loadHost(root), citeAnything, ["new-group"]);

    expect(passed).toBe(false);

    expect(lines).toEqual([
      expect.stringMatching(
        /^new-group: changes the Segment's `subIssues` while the issue listing it is outside the set/,
      ),
    ]);

    expect(requests).toEqual([]);
  });

  test("publishes a new Segment listed by a new Task", async () => {
    const root = createProject({
      ".ai/issues/new-parent.draft.md": parentDraft,
      ".ai/issues/new-group.draft.md": groupDraft,
      ".ai/issues/new-step.draft.md": stepDraft,
    });

    const { lines, passed } = await publishIssues(
      await loadHost(root),
      citeAnything,
      ["new-parent", "new-group", "new-step"],
    );

    expect({ lines, passed }).toMatchObject({ passed: true });
  });

  test("publishes a Segment missing **Done when**, which only check and readiness refuse", async () => {
    const root = createProject({
      ".ai/issues/new-parent.draft.md": parentDraft,
      ".ai/issues/new-group.draft.md": `---\ntitle: Group\ntype: Segment\nsubIssues: ["#{new-step}"]\n---\n\nCompass: the group\n`,
      ".ai/issues/new-step.draft.md": stepDraft,
    });

    const check = await checkIssues(
      await loadHost(root),
      citeAnything,
      ["new-parent", "new-group", "new-step"],
      "worker",
    );

    expect(check.lines).toContain(
      "new-group: **Done when** is missing: write it.",
    );

    const { passed } = await publishIssues(await loadHost(root), citeAnything, [
      "new-parent",
      "new-group",
      "new-step",
    ]);

    expect(passed).toBe(true);
  });

  async function changeClaimedSegment(parent: MockIssue) {
    issues.set(parent.number, parent);

    issues.set(
      31,
      createIssue(31, {
        type: "Segment",
        body: `#${parent.number} · Compass: the segment\n\n${segmentDoneWhen}`,
        subIssues: [32],
      }),
    );

    issues.set(32, createIssue(32, {}));

    const {
      root,
      host,
    } = await claimEdited(["31"], "31", '"#32"', '"#32"\n  - "#{new-step}"');

    await host.workspace.filesystem.write(
      ".ai/issues/new-step.draft.md",
      stepDraft,
    );

    await host.settler.settle();

    return publishIssues(await loadHost(root), citeAnything, [
      "31",
      "new-step",
    ]);
  }

  test("changes a claimed Segment's members under a Task without the Task, never under a Plan", async () => {
    const underTask = await changeClaimedSegment(
      createIssue(30, { subIssues: [31] }),
    );

    expect(underTask.passed).toBe(true);

    findIssue(10).subIssues.push(31);

    const underPlan = await changeClaimedSegment({
      ...findIssue(10),
      subIssues: [11, 12, 31],
    });

    expect(underPlan.lines).toEqual([
      expect.stringMatching(
        /^31: changes the Segment's `subIssues` while the plan holding it is outside the set/,
      ),
    ]);
  });

  test("fails checking a Segment draft listing another Segment draft", async () => {
    const root = createProject({
      ".ai/issues/new-outer.draft.md": `---\ntitle: Outer\ntype: Segment\nsubIssues: ["#{new-inner}"]\n---\n\nCompass: the outer\n\n${segmentDoneWhen}\n`,
      ".ai/issues/new-inner.draft.md": `---\ntitle: Inner\ntype: Segment\nsubIssues: ["#13"]\n---\n\nCompass: the inner\n\n${segmentDoneWhen}\n`,
    });

    const { lines, passed } = await checkIssues(
      await loadHost(root),
      citeAnything,
      ["new-outer", "new-inner"],
      "worker",
    );

    expect(passed).toBe(false);

    expect(lines).toContainEqual(
      expect.stringContaining(
        "A Segment directly under a Segment: list its members in the parent Segment instead.",
      ),
    );
  });

  async function failCreatingExtra(request: string) {
    const root = createProject();

    await claimPlanWithExtra(root);

    failing = request;

    skipRetryDelays();

    await expect(
      publishIssues(await loadHost(root), citeAnything, ["10", "new-extra"]),
    ).rejects.toThrow("500");

    expect(
      listIssueFiles(root, ["14.md", "14.draft.md", "new-extra.draft.md"]),
    ).toEqual(["14.md", "14.draft.md"]);

    return root;
  }

  test("records a created issue before its Blockers write, so a second publish updates it", async () => {
    const root = await failCreatingExtra(
      "POST /repos/AUAUST/app/issues/14/issue-field-values",
    );

    expect(read(root, "14.draft.md")).toContain("title: Extra");

    failing = undefined;

    const {
      passed,
    } = await publishIssues(await loadHost(root), citeAnything, ["10", "14"]);

    expect(passed).toBe(true);

    expect(
      requests.filter((request) => {
        return request === "POST /repos/AUAUST/app/issues";
      }),
    ).toHaveLength(1);

    expect(findIssue(14)).toMatchObject({ title: "Extra", type: "Task" });
  });

  test("leaves a created issue as a claim when a request fails, and a second publish completes the set", async () => {
    const root = await failCreatingExtra("PATCH /repos/AUAUST/app/issues/14");

    expect(read(root, "10.draft.md")).toContain('ref: "#14"');

    failing = undefined;

    const {
      passed,
    } = await publishIssues(await loadHost(root), citeAnything, ["10", "14"]);

    expect(passed).toBe(true);

    expect(findIssue(10).subIssues).toEqual([11, 14, 12]);

    expect(findIssue(14).fields.has("Blockers")).toBe(false);

    expect(
      listIssueFiles(root, ["10.md", "10.draft.md", "14.md", "14.draft.md"]),
    ).toEqual([]);
  });

  test("claims a Task without its chain and publishes the same header back", async () => {
    const published = taskBody.replace(
      "#10 · Compass: the extra",
      "#10 › #11 · Pipeline: gist",
    );

    findIssue(13).body = published;

    const root = createProject();

    await claimIssues(await loadHost(root), ["13"]);

    expect(read(root, "13.draft.md")).toContain(
      "---\n\nPipeline: gist\n\n## Context",
    );

    const {
      passed,
    } = await publishIssues(await loadHost(root), citeAnything, ["13"]);

    expect(passed).toBe(true);

    expect(findIssue(13).body).toBe(published);
  });

  test("renders the chain of a new Task listed in a new Segment under a claimed Plan", async () => {
    const { root, host } = await claimEdited(
      ["10"],
      "10",
      '  - ref: "#12"',
      '  - ref: "#{new-group}"\n    gist: the group\n    sections: []\n  - ref: "#12"',
    );

    await host.workspace.filesystem.write(
      ".ai/issues/new-group.draft.md",
      groupDraft,
    );

    await host.workspace.filesystem.write(
      ".ai/issues/new-step.draft.md",
      stepDraft,
    );

    await host.settler.settle();

    const { lines, passed } = await publishIssues(
      await loadHost(root),
      citeAnything,
      ["10", "new-group", "new-step"],
    );

    expect({ lines, passed }).toMatchObject({ passed: true });

    const group = [...issues.values()].find(({ title }) => title === "Group");

    const step = [...issues.values()].find(({ title }) => title === "Step");

    expect(group?.body).toBe(`#10 · Compass: the group\n\n${segmentDoneWhen}`);

    expect(step?.body.split("\n")[0]).toBe(
      `#10 › #${group?.number} · Compass: the step`,
    );
  });

  test("fails moving a Segment to another Plan without its members' drafts before any request", async () => {
    const root = createProject();

    const host = await loadHost(root);

    await claimIssues(host, ["10", "11"]);

    await host.workspace.filesystem.write(
      ".ai/issues/10.draft.md",
      read(root, "10.draft.md").replace(
        '  - ref: "#11"\n    gist: the segment\n    sections:\n      - Compass\n      - done\n',
        "",
      ),
    );

    await host.workspace.filesystem.write(
      ".ai/issues/new-other.draft.md",
      `---\ntitle: Other\ntype: Plan\nsubIssues:\n  - ref: "#11"\n    gist: the segment\n    sections: []\n---\n\n## Compass\n\ng\n\n## Decisions\n\n- d\n`,
    );

    await host.settler.settle();

    requests = [];

    const { lines, passed } = await publishIssues(
      await loadHost(root),
      citeAnything,
      ["10", "11", "new-other"],
    );

    expect(passed).toBe(false);

    expect(lines).toEqual([
      expect.stringMatching(
        /^11: changes the ancestors of #13 outside the set: claim them/,
      ),
    ]);

    expect(listWrites()).toEqual([]);
  });

  async function moveIntoPlan(parent: MockIssue) {
    parent.subIssues.push(20);

    issues.set(parent.number, parent);

    issues.set(
      20,
      createIssue(20, {
        body: taskBody.replace("#10 · ", () => {
          return parent.type === "Plan"
            ? `#${parent.number} · `
            : "#10 › #12 · ";
        }),
      }),
    );

    const root = createProject();

    const host = await loadHost(root);

    await claimIssues(host, ["10", "20"]);

    await host.workspace.filesystem.write(
      ".ai/issues/10.draft.md",
      read(root, "10.draft.md").replace(
        '  - ref: "#12"',
        '  - ref: "#20"\n    gist: the moved\n    sections: []\n  - ref: "#12"',
      ),
    );

    await host.workspace.filesystem.write(
      ".ai/issues/20.draft.md",
      withResplit(read(root, "20.draft.md"), "the moved stands alone"),
    );

    await host.settler.settle();

    requests = [];

    return publishIssues(await loadHost(root), citeAnything, ["10", "20"]);
  }

  test("moves an issue out of a Task outside the set by replacing its parent", async () => {
    const { lines, passed } = await moveIntoPlan(findIssue(12));

    expect({ lines, passed }).toMatchObject({ passed: true });

    expect(links).toEqual([
      expect.objectContaining({ sub_issue_id: 1020, replace_parent: true }),
    ]);

    expect(findIssue(20).body.split("\n")[0]).toBe("#10 · Compass: the extra");
  });

  test("fails moving an issue out of a Plan outside the set before any write", async () => {
    const {
      lines,
      passed,
    } = await moveIntoPlan(createIssue(30, { type: "Plan", body: planBody }));

    expect(passed).toBe(false);

    expect(lines).toEqual([
      expect.stringMatching(
        /^10: moves #20 out of the Plan #30, .*`metalbrain planning issue claim 30`/,
      ),
    ]);

    expect(listWrites()).toEqual([]);
  });

  test("publishes a draft edit when the claimed base differs from GitHub only by formatting", async () => {
    const root = createFormattedProject();

    const { lines, passed } = await claimTable(root, undefined);

    expect({ last: lines.at(-1), passed }).toEqual({
      last: "13: published as #13",
      passed: true,
    });

    expect(findIssue(13).body).toContain("- Done more.");
  });

  test("publishes a section changed in the draft beside another GitHub changed", async () => {
    const root = createFormattedProject();

    const { passed } = await claimTable(root, "- remote");

    expect(passed).toBe(true);

    expect(findIssue(13).body).toContain("- Done more.");

    expect(findIssue(13).body).toContain("- remote");
  });

  test("claims an issue's files already formatted", async () => {
    findIssue(13).body = tableBody;

    const root = createFormattedProject();

    await claimIssues(await loadHost(root), ["13"]);

    for (const file of ["13.md", "13.draft.md"]) {
      const content = read(root, file);

      expect(await format(content, { parser: "markdown" })).toBe(content);
    }
  });
});

describe("parts of a draft changed by command", () => {
  const first = "First choice. Premise: a.";
  const second = "Second choice. Premise: b.";

  function run(root: string, ...argv: readonly string[]) {
    return runIssue(root, "part", ...argv);
  }

  function publishDecisions(number: number) {
    findIssue(number).body = taskBody.replace(
      "## Done when",
      () => `## Decisions\n\n1. ${first}\n2. ${second}\n\n## Done when`,
    );
  }

  function editRemote(number: number, from: string, to: string) {
    const issue = findIssue(number);

    issue.body = issue.body.replace(from, () => to);
  }

  test("adds, replaces, removes, disproves and moves parts of claimed issues, sent by one write each at publish", async () => {
    const root = createFormattedProject();

    publishDecisions(13);

    expect(
      await run(root, "add", "13", "decision", "Third. Premise: c."),
    ).toEqual(["13: claimed", "13: Decisions 3 added"]);

    await run(root, "update", "13", "Decisions", "1", "Changed. Premise: a.");

    await run(root, "add", "13", "Leads", "Seen at x. Bears on y.");

    await run(root, "disprove", "13", "Leads", "1", "y never ran.");

    await run(root, "add", "13", "Decisions", "Fourth. Premise: d.");

    expect(await run(root, "remove", "13", "Decisions", "3")).toEqual([
      expect.stringMatching(/^13: Decisions 3 removed without a note/),
    ]);

    expect(
      await run(root, "move", "13", "Decisions", "2", "--to", "12"),
    ).toEqual(["12: claimed", "13: Decisions 2 moved to Decisions 1 of #12"]);

    requests = [];

    await publishIssues(await loadHost(root), citeAnything, ["12", "13"]);

    expect(findIssue(13).body).toContain(
      "1. Changed. Premise: a.\n2. ~~Moved to Decisions 1 of #12~~\n3. Fourth. Premise: d.",
    );

    expect(findIssue(13).body).toContain(
      "1. ~~Seen at x. Bears on y.~~ y never ran.",
    );

    expect(findIssue(12).body).toContain(`1. ${second}`);

    expect(
      listWrites().filter((request) => request.startsWith("PATCH")),
    ).toEqual([
      "PATCH /repos/AUAUST/app/issues/12",
      "PATCH /repos/AUAUST/app/issues/13",
    ]);
  });

  test("refuses a text over its cap before claiming, and a published part removed without a note", async () => {
    const root = createFormattedProject();

    publishDecisions(13);

    await expect(
      run(root, "add", "13", "Decisions", "word ".repeat(41)),
    ).rejects.toThrow("runs 41 words, over 40");

    expect(listIssueFiles(root, ["13.draft.md"])).toEqual([]);

    await expect(run(root, "remove", "13", "Decisions", "1")).rejects.toThrow(
      "say what became of it",
    );

    await expect(
      run(
        root,
        "remove",
        "13",
        "Decisions",
        "1",
        "--dropped",
        "word ".repeat(15),
      ),
    ).rejects.toThrow("over 15");

    await expect(run(root, "add", "13", "Context", "x")).rejects.toThrow(
      "holds no numbered parts",
    );
  });

  test("merges a list whose notes share one text", async () => {
    const root = createFormattedProject();

    publishDecisions(13);

    const note = "~~Merged into Decisions 2~~";

    editRemote(
      13,
      second,
      `${second}\n3. ${note}\n4. ${note}\n5. Fifth. Premise: e.`,
    );

    await run(
      root,
      "remove",
      "13",
      "Decisions",
      "5",
      "--merged-into",
      "Decisions 2",
    );

    editRemote(13, second, "Theirs. Premise: b.");

    await expect(
      publishIssues(await loadHost(root), citeAnything, ["13"]),
    ).resolves.toMatchObject({ passed: true });

    expect(findIssue(13).body).toContain(
      `2. Theirs. Premise: b.\n3. ${note}\n4. ${note}\n5. ${note}`,
    );
  });

  test("merges different parts changed on both sides, renumbers a new one, and refuses the same part", async () => {
    const root = createFormattedProject();

    publishDecisions(13);

    await run(root, "update", "13", "Decisions", "1", "Mine. Premise: a.");

    await run(root, "add", "13", "Decisions", "Added here. Premise: c.");

    editRemote(13, second, "Theirs. Premise: b.\n3. Added there. Premise: d.");

    const {
      lines,
      passed,
    } = await publishIssues(await loadHost(root), citeAnything, ["13"]);

    expect(passed).toBe(true);

    expect(lines).toContain(
      "13: Decisions 3 is now 4, as GitHub gave 3 to another since the claim",
    );

    expect(findIssue(13).body).toContain(
      "1. Mine. Premise: a.\n2. Theirs. Premise: b.\n3. Added there. Premise: d.\n4. Added here. Premise: c.",
    );

    await run(root, "update", "13", "Decisions", "1", "Again. Premise: a.");

    await run(
      root,
      "add",
      "13",
      "Decisions",
      "As Decisions 5 says. Premise: e.",
    );

    editRemote(13, "Mine.", "Remote.");

    editRemote(13, "Premise: c.", "Premise: c.\n5. Taken. Premise: f.");

    requests = [];

    const refused = await publishIssues(await loadHost(root), citeAnything, [
      "13",
    ]);

    expect(refused.lines).toEqual([
      expect.stringMatching(/^13: \*\*Decisions\*\* 1 changed both/),
      expect.stringMatching(/^13: cites Decisions 5 of 13.*cite 6$/),
    ]);

    expect(listWrites()).toEqual([]);
  });

  test("sets fields, blockers and state, and moves an issue to another parent through both parents' drafts", async () => {
    const root = createFormattedProject();

    await runIssue(
      root,
      "update",
      "13",
      "--fields",
      "nature=Chore",
      "--blocked-by",
      "11",
      "--state",
      "not planned",
    );

    expect(read(root, "13.draft.md")).toMatch(
      /Nature: Chore[\s\S]*blockedBy:\n {2}- "#11"\nstate: not planned/,
    );

    await expect(
      runIssue(root, "update", "13", "--fields", "Nature=Odd"),
    ).rejects.toThrow("is not an option of Nature");

    await expect(
      runIssue(root, "update", "13", "--fields", "Nature="),
    ).rejects.toThrow("--unset empties one");

    expect(
      await runIssue(
        root,
        "update",
        "12",
        "--parent",
        "13",
        "--why",
        "fits it",
      ),
    ).toEqual([
      "10: claimed",
      "12: claimed",
      "12: listed in 13",
      expect.stringMatching(/^12: .*write the header line for 13, now `.+`$/),
      "Publish 10,13,12 together",
    ]);

    expect(read(root, "10.draft.md")).not.toContain("#12");

    expect(read(root, "10.draft.md")).toContain("resplit: fits it");

    expect(read(root, "13.draft.md")).toContain('subIssues:\n  - "#12"');

    expect(read(root, "12.draft.md")).toContain("resplit: fits it");
  });

  test("refuses an issue moved under itself or one below it, changing no parent", async () => {
    issues.set(12, { ...findIssue(12), subIssues: [20] });

    issues.set(
      20,
      createIssue(20, { body: taskBody.replace("#10 · ", "#10 › #12 · ") }),
    );

    const root = createFormattedProject();

    await expect(
      runIssue(root, "update", "12", "--parent", "12"),
    ).rejects.toThrow("cannot be its own parent");

    await expect(
      runIssue(root, "update", "12", "--parent", "20", "--why", "fits it"),
    ).rejects.toThrow("which is below it");

    expect(read(root, "10.draft.md")).toContain("#12");
    expect(read(root, "20.draft.md")).not.toContain('#12"');
  });

  test("empties a field and a list, places a sub-issue after another, and takes one out of its parent", async () => {
    const root = createFormattedProject();

    await runIssue(root, "update", "13", "--blocked-by", "11");

    await runIssue(root, "update", "13", "--fields", "Blockers=Delayed");

    const set = /^Blockers:\n {2}- Delayed$[\s\S]*^blockedBy:\n {2}- "#11"$/m;

    expect(read(root, "13.draft.md")).toMatch(set);

    await runIssue(root, "update", "13", "--unset", "blockedBy,Blockers");

    expect(read(root, "13.draft.md")).toMatch(
      /^Blockers: \[\]$[\s\S]*^blockedBy: \[\]$/m,
    );

    await expect(
      runIssue(root, "update", "13", "--unset", "Nature"),
    ).rejects.toThrow("set Nature");

    await expect(
      runIssue(root, "update", "11", "--after", "12"),
    ).rejects.toThrow("pass --parent too");

    await runIssue(root, "update", "11", "--parent", "10", "--after", "12");

    function listChildren() {
      return [...read(root, "10.draft.md").matchAll(/ref: "(#\d+)"/g)].map(
        ([, child]) => child,
      );
    }

    expect(listChildren().slice(0, 2)).toEqual(["#12", "#11"]);

    expect(
      await runIssue(
        root,
        "update",
        "12",
        "--parent",
        "none",
        "--why",
        "stands alone",
      ),
    ).toEqual(["12: claimed", "12: taken out of 10", "Publish 10,12 together"]);

    expect(read(root, "12.draft.md")).not.toMatch(/^resplit:| · /m);

    expect(listChildren()).not.toContain("#12");

    expect(read(root, "10.draft.md")).toContain("resplit: stands alone");
  });
});

describe("registered repositories", () => {
  test("renders references relative to each draft's target repository", async () => {
    const root = createProject({
      ".ai/issues/toolkit.new-port.draft.md": `---
title: Port
type: Task
Nature: Feature
---

## Context

Follows #{app.12} and #{toolkit.45}.

## Done when

- Done.
`,
      ".ai/issues/new-local.draft.md": `---
title: "Local after #{toolkit.new-port}, #{app.7} and \`#{app.8}\`"
type: Task
Nature: Feature
blockedBy: ["#{toolkit.new-port}"]
---

## Context

Follows #{app.7}.

## Done when

- Done.

## Tests

- t → passes
`,
    });

    const { lines, passed } = await publishIssues(
      await loadHost(root),
      citeAnything,
      ["toolkit.new-port", "new-local"],
    );

    expect({ lines, passed }).toMatchObject({ passed: true });

    expect(findIssue(46, "toolkit").body).toContain(
      "Follows AUAUST/app#12 and #45.",
    );

    expect(findIssue(46, "toolkit").body.split("\n")[0]).toBe(
      renderExternalWriteMarker("AUAUST/app"),
    );

    expect(findIssue(14).body).toContain("Follows #7.");

    expect(findIssue(14).body).not.toContain(externalWritePrefix);

    expect(findIssue(14).title).toBe(
      "Local after AUAUST/toolkit#46, #7 and `#{app.8}`",
    );

    expect(requests).toContain(
      "POST /repos/AUAUST/app/issues/14/dependencies/blocked_by",
    );
  });

  test("reads every reference form in manifests and texts, links and renders each canonically", async () => {
    const root = createProject({
      ".ai/issues/new-tree.draft.md": `---
title: Tree after https://github.com/AUAUST/app/issues/12
type: Plan
subIssues:
  - ref: leaf
    gist: "After #{toolkit.45}"
    sections: []
  - ref: toolkit.45
    gist: "The port"
    sections: []
---

## Compass

See AUAUST/toolkit#45, other/lib#3 and [this](https://github.com/AUAUST/app/issues/12).

## Decisions

- d

## Done when

- d
`,
      ".ai/issues/new-leaf.draft.md": `---
title: Leaf
type: Task
Nature: Feature
blockedBy: [12, "https://github.com/AUAUST/app/issues/13"]
---

Compass: the leaf

## Context

c

## Done when

- Done.

## Tests

- t → passes
`,
    });

    const port = findIssue(45, "toolkit");

    port.body = port.body.replace(foreignTests, "");

    await claimIssues(await loadHost(root), ["AUAUST/toolkit#45"]);

    const host = await loadHost(root);

    await expect(
      checkIssues(host, citeAnything, ["tree", "leaf"], "worker"),
    ).resolves.toMatchObject({ passed: true });

    await expect(
      publishIssues(host, citeAnything, ["tree", "leaf", "toolkit.45"]),
    ).resolves.toMatchObject({ passed: true });

    const tree = findIssue(14);

    expect(tree).toMatchObject({
      title: "Tree after #12",
      subIssues: [15],
      toolkitSubIssues: [45],
    });

    expect(tree.body).toContain(
      "See AUAUST/toolkit#45, other/lib#3 and [this](https://github.com/AUAUST/app/issues/12).",
    );

    expect(tree.body).toContain("1. #15: After AUAUST/toolkit#45");
    expect(tree.body).toContain("2. AUAUST/toolkit#45: The port");

    expect(
      requests.filter((request) => {
        return (
          request === "POST /repos/AUAUST/app/issues/15/dependencies/blocked_by"
        );
      }),
    ).toHaveLength(2);
  });

  test("reads a claimed child respelled as its URL as unchanged", async () => {
    const root = createProject({});

    await claimIssues(await loadHost(root), ["10"]);

    const host = await loadHost(root);

    await host.workspace.filesystem.write(
      ".ai/issues/10.draft.md",
      read(root, "10.draft.md").replace(
        '"#12"',
        "https://github.com/AUAUST/app/issues/12",
      ),
    );

    await host.settler.settle();

    findIssue(10).body = planBody.replace("the task", "the edited task");

    await expect(
      publishIssues(await loadHost(root), citeAnything, ["10"]),
    ).resolves.toMatchObject({ passed: true });

    expect(findIssue(10).body).toContain("2. #12: the edited task");
  });

  test("refuses an unregistered name in a gist and notes a reference in a code span", async () => {
    const root = createProject({
      ".ai/issues/new-tree.draft.md": `---
title: Tree
type: Plan
subIssues:
  - ref: 12
    gist: "After #{unknown.1}"
    sections: []
  - ref: other/lib#3
    gist: "Outside"
    sections: []
---

## Compass

See \`#{unknown.2}\`.

## Decisions

- d

## Done when

- d
`,
    });

    const host = await loadHost(root);

    const {
      lines,
      passed,
    } = await checkIssues(host, citeAnything, ["tree"], "worker");

    expect(passed).toBe(false);

    for (const part of [
      "`#{unknown.1}`: Unknown repository `unknown`; registered: app (",
      "`other/lib#3`: Unknown repository `other/lib`",
      "info: `#{unknown.2}` is in a code span",
    ]) {
      expect(lines).toContainEqual(expect.stringContaining(part));
    }

    await expect(
      publishIssues(host, citeAnything, ["tree"]),
    ).resolves.toMatchObject({ passed: false });
  });

  test("lists the registered names for an unknown repository", async () => {
    const root = createProject({
      ".ai/issues/new-lost.draft.md": `---
title: Lost
type: Task
Nature: Feature
---

## Context

See #{unknown.1}.

## Done when

- Done.

## Tests

- t → passes
`,
    });

    const { lines, passed } = await checkIssues(
      await loadHost(root),
      citeAnything,
      ["new-lost"],
      "worker",
    );

    expect(passed).toBe(false);

    expect(lines).toContainEqual(
      expect.stringContaining(
        "Unknown repository `unknown`; registered: app (",
      ),
    );
  });

  function listBlockersWrites() {
    return listWrites().filter((request) => {
      return request.includes("issue-field-values");
    });
  }

  test("claims another repository's issue without the lock, its references qualified", async () => {
    findIssue(
      45,
      "toolkit",
    ).body = "## Context\n\nAfter #186 and AUAUST/app#5.\n\n## Done when\n\n- Done.\n\n## Tests\n\n- t";

    findIssue(45, "toolkit").title = "Port after AUAUST/app#5";

    const root = createProject();

    expect(
      await claimIssues(await loadHost(root), ["AUAUST/toolkit#45"]),
    ).toEqual(["toolkit.45"]);

    expect(
      listIssueFiles(root, ["toolkit.45.md", "toolkit.45.draft.md"]),
    ).toEqual(["toolkit.45.md", "toolkit.45.draft.md"]);

    expect(read(root, "toolkit.45.draft.md")).toContain(
      "After #{toolkit.186} and #{app.5}.",
    );

    expect(read(root, "toolkit.45.draft.md")).toContain(
      'title: "Port after #{app.5}"',
    );

    expect(listBlockersWrites()).toEqual([]);
  });

  test("publishes another repository's claimed issue merged with a GitHub edit, without the lock", async () => {
    findIssue(45, "toolkit").body = taskBody
      .replace("#10 · Compass: the extra\n\n", "")
      .replace(foreignTests, "");

    const root = createProject();

    const host = await loadHost(root);

    await claimIssues(host, ["toolkit.45"]);

    await host.workspace.filesystem.write(
      ".ai/issues/toolkit.45.draft.md",
      read(root, "toolkit.45.draft.md").replace("- Done.", "- Done more."),
    );

    await host.settler.settle();

    findIssue(45, "toolkit").title = "Remote";

    const {
      lines,
      passed,
    } = await publishIssues(await loadHost(root), citeAnything, ["toolkit.45"]);

    expect({ last: lines.at(-1), passed }).toEqual({
      last: "toolkit.45: published as #45",
      passed: true,
    });

    expect(findIssue(45, "toolkit").title).toBe("Remote");

    expect(findIssue(45, "toolkit").body).toContain("- Done more.");

    expect(listBlockersWrites()).toEqual([]);
  });

  test("fails a set re-parenting another repository's issue it does not claim", async () => {
    const { root } = await claimEdited(
      ["10", "11"],
      "11",
      '  - "#13"',
      '  - "#13"\n  - "#{toolkit.45}"',
    );

    requests = [];

    const {
      lines,
      passed,
    } = await publishIssues(await loadHost(root), citeAnything, ["10", "11"]);

    expect(passed).toBe(false);

    expect(lines).toEqual([
      expect.stringContaining(
        "11: changes the ancestors of #{toolkit.45} outside the set: claim them with `metalbrain planning issue claim toolkit.45`",
      ),
    ]);

    expect(listWrites()).toEqual([]);
  });

  describe("with the labels of the draft's repository withheld", () => {
    const { labels: _labels, ...withheld } = snapshot.repositories.toolkit;

    const file = ".ai/issues/toolkit.45.draft.md";

    async function claimWithheld(label: string) {
      visibilities.app = "public";

      findIssue(45, "toolkit").labels = ["Tooling"];

      findIssue(45, "toolkit").body = taskBody
        .replace("#10 · Compass: the extra\n\n", "")
        .replace(foreignTests, "");

      const root = createProject({
        ".config/metalbrain/github.json": JSON.stringify({
          ...snapshot,
          repositories: { ...snapshot.repositories, toolkit: withheld },
        }),
      });

      const host = await loadHost(root);

      await claimIssues(host, ["toolkit.45"]);

      expect(read(root, "toolkit.45.draft.md")).toMatch(
        /# Options: withheld .*`gh label list --repo AUAUST\/toolkit .*`\nlabels:/u,
      );

      await host.workspace.filesystem.write(
        file,
        read(root, "toolkit.45.draft.md").replace("- Tooling", () => {
          return `- ${label}`;
        }),
      );

      await host.settler.settle();

      requests = [];

      return loadHost(root);
    }

    test("passes the check unchecked, then refuses to publish a label GitHub lacks before any write", async () => {
      const host = await claimWithheld("Missing");

      const checked = await checkIssues(
        host,
        citeAnything,
        ["toolkit.45"],
        "worker",
      );

      expect(checked.passed).toBe(true);

      expect(checked.lines).toContainEqual(
        expect.stringMatching(
          /^toolkit\.45: info: labels: not checked .*`gh label list/u,
        ),
      );

      expect(requests).toEqual([]);

      expect(await publishIssues(host, citeAnything, ["toolkit.45"])).toEqual({
        passed: false,
        lines: [
          'toolkit.45: labels.0: "Missing" is not a label of AUAUST/toolkit: use Tooling',
        ],
      });

      expect(listWrites()).toEqual([]);
    });

    test("publishes a label GitHub has", async () => {
      const host = await claimWithheld("Tooling");

      const {
        passed,
      } = await publishIssues(host, citeAnything, ["toolkit.45"]);

      expect(passed).toBe(true);

      expect(findIssue(45, "toolkit").labels).toEqual(["Tooling"]);
    });
  });

  function createForeignDraft(reference: string) {
    return createProject({
      ".ai/issues/toolkit.new-foo.draft.md": `---
title: Foo
type: Task
Nature: Feature
---

## Context

After ${reference}.

## Done when

- Done.
`,
    });
  }

  test("fails a bare reference in a draft of another repository and passes its qualified form", async () => {
    const bare = await checkIssues(
      await loadHost(createForeignDraft("#186")),
      citeAnything,
      ["toolkit.new-foo"],
      "worker",
    );

    expect(bare.passed).toBe(false);

    expect(bare.lines).toContainEqual(
      expect.stringContaining("`#186` is bare in a draft of AUAUST/toolkit"),
    );

    const qualified = await checkIssues(
      await loadHost(createForeignDraft("#{toolkit.186}")),
      citeAnything,
      ["toolkit.new-foo"],
      "worker",
    );

    expect(qualified.passed).toBe(true);
  });

  function createCrashDraft(fix: string) {
    return createProject({
      ".ai/issues/toolkit.new-crash.draft.md": `---
title: Crash
type: Problem
Defect: Bug
---

## Context

Running \`port\` from #{app.12} crashes.

## Leads

- The stack trace ends in \`parse\`.
${fix}`,
    });
  }

  test("refuses **Fix** in a draft of another repository, naming that repository's agents", async () => {
    const root = createCrashDraft("\n## Fix\n\nGuard `parse`.\n");

    const { lines, passed } = await publishIssues(
      await loadHost(root),
      citeAnything,
      ["toolkit.new-crash"],
    );

    expect({ lines, passed }).toEqual({
      lines: expect.arrayContaining([
        "toolkit.new-crash: **Fix** states a cause, mechanism or approach in AUAUST/toolkit's code, which AUAUST/toolkit's agents settle: a draft written from AUAUST/app keeps only **Context**, **Leads**, and **Done when**, stating the symptoms you see and the outcome you need. Delete **Fix**.",
      ]),
      passed: false,
    });
  });

  test("publishes a draft of another repository holding only **Context** and **Leads** with the external write marker", async () => {
    const root = createCrashDraft("");

    const { passed } = await publishIssues(await loadHost(root), citeAnything, [
      "toolkit.new-crash",
    ]);

    expect(passed).toBe(true);

    expect(findIssue(46, "toolkit").body.split("\n")[0]).toBe(
      renderExternalWriteMarker("AUAUST/app"),
    );
  });

  test("refuses a new Plan drafted for another repository", async () => {
    const root = createProject({
      ".ai/issues/toolkit.new-roadmap.draft.md": `---
title: Roadmap
type: Plan
---

${planBody}
`,
    });

    const { lines, passed } = await checkIssues(
      await loadHost(root),
      citeAnything,
      ["toolkit.new-roadmap"],
      "worker",
    );

    expect(passed).toBe(false);

    expect(lines).toContain(
      "toolkit.new-roadmap: A new Plan for AUAUST/toolkit cannot be drafted from AUAUST/app: planning belongs to the repository owning the work, so AUAUST/toolkit's agents plan it. Draft your need as a Task or Problem instead.",
    );
  });

  test.each([
    { app: "private", origin: "AUAUST/toolkit" },
    { app: "public", origin: undefined },
  ] as const)(
    "republishes the published Plan of another repository, $app, with a new issue of its tree",
    async ({ app, origin }) => {
      visibilities.app = app;

      const root = createProject({
        "package.json": JSON.stringify({
          name: "@auaust/toolkit",
          type: "module",
        }),
        ".config/metalbrain.mjs": renderConfig("toolkit"),
      });

      const host = await loadHost(root);

      await claimIssues(host, ["app.10"]);

      await host.workspace.filesystem.write(
        ".ai/issues/app.10.draft.md",
        read(root, "app.10.draft.md").replace(
          '  - ref: "#{app.12}"',
          '  - ref: "#{app.new-need}"\n    gist: the need\n    sections: []\n  - ref: "#{app.12}"',
        ),
      );

      await host.workspace.filesystem.write(
        ".ai/issues/app.new-need.draft.md",
        `---\ntitle: Need\ntype: Task\nNature: Feature\n---\n\n${taskBody.replace("#10 · Compass: the extra", "Compass: the need").replace(foreignTests, "")}\n`,
      );

      await host.settler.settle();

      const { lines, passed } = await publishIssues(
        await loadHost(root),
        citeAnything,
        ["app.10", "app.new-need"],
      );

      expect({ lines, passed }).toMatchObject({ passed: true });

      expect(findIssue(10).body).not.toContain(externalWritePrefix);

      expect(findIssue(10).comments).toEqual([
        {
          id: 1,
          body: expect.stringMatching(
            new RegExp(
              String.raw`^External write log\n\n- \d{4}-\d{2}-\d{2} · ${origin ?? "a private repository"}$`,
            ),
          ),
        },
      ]);

      expect(findIssue(14).body.split("\n").slice(0, 3)).toEqual([
        renderExternalWriteMarker(origin),
        "",
        "#10 · Compass: the need",
      ]);
    },
  );

  test("drops the external write marker when the target repository republishes the issue", async () => {
    findIssue(
      45,
      "toolkit",
    ).body = `${renderExternalWriteMarker("AUAUST/app")}\n\n${taskBody.replace("#10 · Compass: the extra\n\n", "")}`;

    const root = createProject({
      "package.json": JSON.stringify({
        name: "@auaust/toolkit",
        type: "module",
      }),
      ".config/metalbrain.mjs": renderConfig("toolkit"),
    });

    await claimIssues(await loadHost(root), ["45"]);

    expect(read(root, "45.draft.md")).not.toContain(externalWritePrefix);

    const {
      passed,
    } = await publishIssues(await loadHost(root), citeAnything, ["45"]);

    expect(passed).toBe(true);

    expect(findIssue(45, "toolkit").body).toBe(
      taskBody.replace("#10 · Compass: the extra\n\n", ""),
    );
  });

  test("claims a Plan's roadmap line naming a toolkit sub-issue and publishes it back unchanged", async () => {
    const body = planBody.replace(
      "2. #12: the task",
      "2. #12: the task\n3. AUAUST/toolkit#45: the port · [Decisions](#decisions)",
    );

    findIssue(10).body = body;

    findIssue(10).toolkitSubIssues = [45];

    const root = createProject();

    await claimIssues(await loadHost(root), ["10"]);

    expect(read(root, "10.draft.md")).toContain(`  - ref: "#{toolkit.45}"
    gist: the port
    sections:
      - Decisions`);

    const {
      passed,
    } = await publishIssues(await loadHost(root), citeAnything, ["10"]);

    expect(passed).toBe(true);

    expect(findIssue(10).body).toBe(body);
  });

  test("renders the chain of a toolkit Task under a Segment and passes its header check", async () => {
    const { root, host } = await claimEdited(
      ["10", "11"],
      "11",
      '  - "#13"',
      '  - "#13"\n  - "#{toolkit.new-port}"',
    );

    await host.workspace.filesystem.write(
      ".ai/issues/toolkit.new-port.draft.md",
      `---\ntitle: Port\ntype: Task\nNature: Feature\n---\n\n${taskBody.replace("#10 · Compass: the extra", "Compass: the port").replace(foreignTests, "")}\n`,
    );

    await host.settler.settle();

    const { lines, passed } = await publishIssues(
      await loadHost(root),
      citeAnything,
      ["10", "11", "toolkit.new-port"],
    );

    expect({ lines, passed }).toMatchObject({ passed: true });

    expect(findIssue(11).toolkitSubIssues).toEqual([46]);

    expect(findIssue(46, "toolkit").body.split("\n").slice(0, 3)).toEqual([
      renderExternalWriteMarker("AUAUST/app"),
      "",
      "AUAUST/app#10 › AUAUST/app#11 · Compass: the port",
    ]);

    const check = await checkIssues(
      await loadHost(root),
      citeAnything,
      ["toolkit.46"],
      "worker",
    );

    expect(check.lines).toEqual(["#46 ready"]);
  });

  test("checks a published issue of a registered repository", async () => {
    const root = createProject();

    await checkIssues(
      await loadHost(root),
      citeAnything,
      ["toolkit.45"],
      "worker",
    );

    expect(requests).toContain("GET /repos/AUAUST/toolkit/issues/45");
  });
});

describe("publishing where one repository is public", () => {
  test("refuses a private parent of a public sub-issue before any write", async () => {
    visibilities.toolkit = "public";

    const { root, host } = await claimEdited(
      ["10", "11"],
      "11",
      '  - "#13"',
      '  - "#13"\n  - "#{toolkit.new-port}"',
    );

    await host.workspace.filesystem.write(
      ".ai/issues/toolkit.new-port.draft.md",
      `---\ntitle: Port\ntype: Task\nNature: Feature\n---\n\n${taskBody.replace("#10 · Compass: the extra", "Compass: the port").replace(foreignTests, "")}\n`,
    );

    await host.settler.settle();

    requests = [];

    const { lines, passed } = await publishIssues(
      await loadHost(root),
      citeAnything,
      ["10", "11", "toolkit.new-port"],
    );

    expect(passed).toBe(false);

    expect(lines).toEqual([
      expect.stringContaining(
        "11: the parent of `#{toolkit.new-port}` references `AUAUST/app`",
      ),
    ]);

    expect(listWrites()).toEqual([]);
  });

  test("refuses the header of a public issue linking its private ancestors", async () => {
    visibilities.toolkit = "public";

    findIssue(11).toolkitSubIssues = [45];

    findIssue(45, "toolkit").body = taskBody
      .replace("#10 · ", "AUAUST/app#10 › AUAUST/app#11 · ")
      .replace(foreignTests, "");

    const root = createProject();

    await claimIssues(await loadHost(root), ["toolkit.45"]);

    requests = [];

    const {
      lines,
      passed,
    } = await publishIssues(await loadHost(root), citeAnything, ["toolkit.45"]);

    expect(passed).toBe(false);

    expect(lines).toEqual([
      expect.stringContaining("toolkit.45: its header references `#10`, `#11`"),
    ]);

    expect(listWrites()).toEqual([]);
  });

  test("refuses logging a private issue's re-split on a public Plan", async () => {
    visibilities.app = "public";

    findIssue(11).toolkitSubIssues = [45];

    const child = taskBody
      .replace("#10 · ", "AUAUST/app#10 › AUAUST/app#11 › #45 · ")
      .replace(foreignTests, "");

    toolkitIssues = new Map([
      [
        45,
        createIssue(45, {
          repository: "toolkit",
          body: child.replace(" › #45", ""),
          toolkitSubIssues: [46],
        }),
      ],
      [46, createIssue(46, { repository: "toolkit", body: child })],
    ]);

    const root = createProject();

    const host = await loadHost(root);

    await claimIssues(host, ["toolkit.45", "toolkit.46"]);

    const { filesystem } = host.workspace;

    await filesystem.write(
      ".ai/issues/toolkit.45.draft.md",
      withResplit(
        read(root, "toolkit.45.draft.md").replace(
          /subIssues:\n {2}- .*/,
          "subIssues: []",
        ),
        "the step folds into the task",
      ),
    );

    await filesystem.write(
      ".ai/issues/toolkit.46.draft.md",
      read(root, "toolkit.46.draft.md").replace("Compass: the extra\n\n", ""),
    );

    await host.settler.settle();

    requests = [];

    const { lines, passed } = await publishIssues(
      await loadHost(root),
      citeAnything,
      ["toolkit.45", "toolkit.46"],
    );

    expect(passed).toBe(false);

    expect(lines).toEqual([
      expect.stringContaining(
        "toolkit.45: the re-split logged on #10 references `toolkit.45`",
      ),
    ]);

    expect(listWrites()).toEqual([]);
  });

  test("refuses the roadmap of a public Plan naming a Segment's private child", async () => {
    visibilities.app = "public";

    findIssue(11).toolkitSubIssues = [45];

    const root = createProject();

    await claimIssues(await loadHost(root), ["10"]);

    requests = [];

    await expect(
      publishIssues(await loadHost(root), citeAnything, ["10"]),
    ).rejects.toThrow("10: the published body references `AUAUST/toolkit#45`");

    expect(listWrites()).toEqual([]);
  });
});

describe("releaseIssues", () => {
  test("removes Drafting from Blockers, keeping the other options", async () => {
    findIssue(12).fields.set("Blockers", ["Drafting", "Delayed"]);

    const host = await loadHost(createProject());

    expect(await releaseIssues(host, ["12", "13"])).toEqual([
      { number: 12, released: true },
      { number: 13, released: false },
    ]);

    expect(findIssue(12).fields.get("Blockers")).toEqual(["Delayed"]);
  });

  test("refuses an issue with a local draft before any request", async () => {
    const host = await loadHost(
      createProject({ ".ai/issues/12.draft.md": extraDraft }),
    );

    await expect(releaseIssues(host, ["12"])).rejects.toThrow(
      ".ai/issues/12.draft.md exists",
    );

    expect(requests).toEqual([]);
  });
});

describe("cached copies after writes", () => {
  test("claim, release and publish leave the written issue's copy and its cached parent's as GitHub holds them", async () => {
    const root = createProject();

    const host = await loadHost(root);

    await readIssue(host, "10");

    await readIssue(host, "12");

    await claimIssues(host, ["12"]);

    requests = [];

    expect((await readIssue(host, "12")).issue.fields).toEqual({
      Nature: "Feature",
      Blockers: ["Drafting"],
    });

    await host.workspace.filesystem.remove(".ai/issues/12.draft.md");

    await host.settler.settle();

    await releaseIssues(host, ["12"]);

    requests = [];

    expect((await readIssue(host, "12")).issue.fields).toEqual({
      Nature: "Feature",
    });

    expect(requests).toEqual([]);

    await claimIssues(host, ["12"]);

    await host.workspace.filesystem.write(
      ".ai/issues/12.draft.md",
      read(root, "12.draft.md").replace("state: open", "state: completed"),
    );

    await host.settler.settle();

    expect((await publishIssues(host, citeAnything, ["12"])).passed).toBe(true);

    requests = [];

    expect((await readIssue(host, "12")).issue.state).toBe("closed");

    expect(
      (await readIssue(host, "10")).issue.subIssues.map(({ number, state }) => {
        return [number, state];
      }),
    ).toEqual([
      [11, "open"],
      [12, "closed"],
    ]);

    expect(requests).toEqual([]);
  });
});

describe("metalbrain planning issue publish", () => {
  test("exits 0 once every draft published, its drafts named in any reference form", async () => {
    const root = createProject({
      ".config/metalbrain.mjs": 'export default { github: { repository: "AUAUST/app", planning: true, repositories: { toolkit: { repository: "AUAUST/toolkit", visibility: "private" } } } };',
    });

    await claimPlanWithExtra(root);

    mockCwd(root);

    const reporter = createTestReporter();

    await runProgram(program({ root: metalbrain }), {
      output: reporter.output,
      argv: ["node", "metalbrain", "planning", "issue", "publish", "#10,extra"],
    });

    const code = process.exitCode;

    process.exitCode = undefined;

    expect(reporter.messages.map(({ text }) => text).slice(-2)).toEqual([
      "10: published as #10",
      "new-extra: published as #14",
    ]);

    expect(code ?? 0).toBe(0);
  });

  test("publishes a claimed leaf's Provides under a plan it does not hold, noting them unchecked", async () => {
    const { host } = await claimEdited(
      ["13"],
      "13",
      "## Done when",
      "## Provides\n\n- Storage: the step\n\n## Done when",
    );

    const { lines, passed } = await publishIssues(host, citeAnything, ["13"]);

    expect({
      passed,
      first: lines[0],
      last: lines.at(-1),
    }).toEqual({
      passed: true,
      first: "13: info: **Provides** not checked: the nearest plan, above `#13`, is not local; claim it to check them.",
      last: "13: published as #13",
    });
  });
});
