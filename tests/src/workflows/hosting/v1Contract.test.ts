import { describe, expect, expectTypeOf, test } from "vitest";
import type { ESLint } from "eslint";

import * as entry from "@auaust/metalbrain/hosting/v1";
import type { HostFunctions, HostInput } from "@auaust/metalbrain/config";
import type {
  CheckFailure,
  HostedAgent,
  HostedProject,
  HostFilesystem,
  HostReporter,
  MetalbrainFile,
  MissingSetup,
  SetupChoice,
} from "@auaust/metalbrain/hosting/v1";
import type { SlotDeclaration } from "@auaust/nexus/extensions";

import { workflowTimeout } from "#tests/constants.ts";
import { openHostedProject } from "#tests/helpers/openHostedProject.ts";

type Answer<Value> = Value | Promise<Value>;

interface FirstFilesystem {
  read(file: string): Promise<string | undefined>;
  exists(file: string): Promise<boolean>;
  isDirectory(directory: string): Promise<boolean>;
  glob(patterns: string | readonly string[]): Promise<readonly string[]>;
  list(directory: string): Promise<readonly string[]>;
  write(file: string, content: string): Promise<void>;
  remove(file: string): Promise<void>;
  changes(): readonly { readonly file: string }[];
}

interface FirstReporter {
  warn(text: string): void;
  info(text: string): void;
}

interface FirstCheckFailure {
  readonly check: string;
  readonly error: unknown;
}

interface FirstAgent {
  readonly name: string;
  readonly shellVariable: string;
}

interface FirstFile {
  readonly name: string;
  readonly globs: readonly string[];
  readonly local: boolean;
}

interface FirstChoice {
  readonly name: string;
  readonly isDefault: boolean;
}

interface FirstMissingSetup {
  readonly part: string;
  readonly title: string;
  readonly isDefault: boolean;
  readonly choices?: readonly FirstChoice[];
}

/**
 * The functions of `hosting/v1` as its first release, 0.6.0, offers them, written
 * apart from the code. A later function joins a copy of its own; nothing here
 * changes, as hosts of that release stay installed.
 */
interface FirstEntry<Project> {
  openProject(
    root: string,
    options: {
      readonly reporter: FirstReporter;
      readonly filesystem: FirstFilesystem;
      readonly preferred?: readonly string[] | undefined;
    },
  ): Promise<Project | undefined>;
  syncProject(
    project: Project,
    options?: {
      readonly parts?: readonly string[];
      readonly except?: readonly string[];
    },
  ): Promise<void>;
  checkProject(project: Project): Promise<readonly FirstCheckFailure[]>;
  reportProject(
    project: Project,
    options?: { readonly reports?: readonly string[] },
  ): Promise<void>;
  listMissingSetup(project: Project): Promise<readonly FirstMissingSetup[]>;
  installSetup(
    project: Project,
    setup: {
      readonly part: string;
      readonly choices?: readonly string[] | undefined;
    },
  ): Promise<void>;
  listFiles(): Promise<readonly FirstFile[]>;
  listAgents(): Promise<readonly FirstAgent[]>;
  listGeneratedRules(project: Project): Promise<readonly string[]>;
  listReferenceFiles(project: Project): Promise<readonly string[]>;
  fillReference(
    project: Project,
    reference: { readonly args: readonly string[]; readonly file: string },
  ): Promise<{ readonly body: string } | { readonly unresolved: string }>;
  findRelatedRecords(
    project: Project,
    commit: {
      readonly subject: string;
      readonly files: readonly string[];
      readonly added: readonly string[];
    },
  ): Promise<readonly string[]>;
  findDisclosure(
    project: Project,
    written: { readonly subject: string; readonly text: string },
  ): Promise<string | undefined>;
  getContributionSlots(): Promise<{
    readonly "agents.instructions": SlotDeclaration<{
      readonly kind: string;
      readonly name: string;
    }>;
  }>;
  loadLintPlugin(): Promise<ESLint.Plugin>;
}

interface FirstShellCommand {
  readonly words: readonly FirstShellWord[];
  readonly assignments: readonly object[];
  readonly redirects: readonly object[];
  readonly input: FirstShellCommand | undefined;
}

type FirstShellWord =
  | { readonly kind: "literal"; readonly text: string }
  | {
      readonly kind: "substitution";
      readonly source: string;
      readonly commands: readonly FirstShellCommand[];
    }
  | { readonly kind: "pattern"; readonly source: string }
  | { readonly kind: "expansion"; readonly source: string };

interface FirstBinaryTrap {
  readonly words: readonly string[];
  load(): Promise<
    (name: string, args: readonly FirstShellWord[]) => string | undefined
  >;
}

/**
 * The host functions a host of 0.6.0 gives, as `FirstEntry` holds its functions.
 */
interface FirstHostFunctions {
  listComments(): Answer<
    readonly {
      readonly file: string;
      readonly line: number;
      readonly column: number;
      readonly text: string;
    }[]
  >;
  lintEdit(file: string): Answer<string | undefined>;
  format(content: string, file: string): Answer<string>;
  listLinkedCheckouts(
    root: string,
  ): Answer<Readonly<Record<string, { readonly directory: string }>>>;
  locateCache(name: string): Answer<string>;
  describeOption(name: string): string | undefined;
  locateExport(name: string, path: string): Answer<string | undefined>;
  findGateBypass(command: string): Answer<string | undefined>;
  listBinaryTraps(): Answer<readonly FirstBinaryTrap[]>;
  checkStop(
    directory: string,
    run: {
      readonly runtime: string;
      readonly session: string;
      readonly agent: string;
      readonly files: readonly string[];
    },
  ): Answer<string | undefined>;
}

/**
 * The host function added after 0.6.0.
 */
interface LintedEndingsFunctions {
  listLintedEndings(): Answer<readonly string[]>;
}

/**
 * The function of `hosting/v1` added after 0.6.6.
 */
interface ContributorsEntry {
  listContributors(): Promise<
    readonly {
      readonly name: string;
      readonly package: { readonly name: string; readonly version: string };
      readonly contributes: object;
    }[]
  >;
}

/**
 * What `hosting/v1` offers on records since after 0.6.7.
 */
interface RecordsEntry<Project> {
  checkRecords(project: Project): Promise<readonly FirstCheckFailure[]>;
  needsRecordsCheck(
    project: Project,
    change: { readonly files: readonly string[] },
  ): Promise<boolean>;
  listFiles(): Promise<
    readonly (FirstFile & { readonly recordsCheckOnly: boolean })[]
  >;
}

type FirstHostInput = {
  readonly [Name in keyof FirstHostFunctions]?:
    FirstHostFunctions[Name] | false;
} & { readonly package?: string };

type StrictFunction<Value> = Value extends (...args: infer Args) => infer Result
  ? (...args: Args) => Result
  : Value;

/**
 * `Contract` with each method as a function property, whose parameters TypeScript
 * compares strictly, as it does not a method's.
 */
type Strict<Contract> = {
  readonly [Name in keyof Contract]: StrictFunction<Contract[Name]>;
};

const first: Strict<
  FirstEntry<HostedProject> & ContributorsEntry & RecordsEntry<HostedProject>
> = entry;

describe("a host of the first release of `hosting/v1`", () => {
  test("reads the answers it did", () => {
    expectTypeOf<HostedProject>().toExtend<{ readonly root: string }>();
    expectTypeOf<CheckFailure>().toExtend<FirstCheckFailure>();
    expectTypeOf<HostedAgent>().toExtend<FirstAgent>();
    expectTypeOf<MetalbrainFile>().toExtend<FirstFile>();
    expectTypeOf<MissingSetup>().toExtend<FirstMissingSetup>();
    expectTypeOf<SetupChoice>().toExtend<FirstChoice>();
  });

  test("hands in a filesystem and a reporter that still suffice", () => {
    expectTypeOf<FirstFilesystem>().toExtend<Strict<HostFilesystem>>();
    expectTypeOf<FirstReporter>().toExtend<Strict<HostReporter>>();
  });

  test("states host functions that are still asked, as they were", () => {
    expectTypeOf<keyof FirstHostFunctions>().toExtend<keyof HostFunctions>();
    expectTypeOf<FirstHostFunctions>().toExtend<Strict<HostFunctions>>();

    expectTypeOf<LintedEndingsFunctions>().toExtend<
      Strict<Required<Pick<HostFunctions, keyof LintedEndingsFunctions>>>
    >();

    expectTypeOf<FirstHostInput>().toExtend<Strict<HostInput>>();
  });

  test("finds every name it knows", { timeout: workflowTimeout }, async () => {
    const { project } = await openHostedProject(
      { preferred: ["claude"] },
      { ".claude/settings.json": "{}\n" },
    );

    for (const part of [
      "generated-rules",
      "instructions",
      "references",
      "settings",
    ]) {
      await first.syncProject(project, { parts: [part] });
    }

    await first.reportProject(project, {
      reports: ["findings", "integration", "missing-rules", "missing-compass"],
    });

    const files = await first.listFiles();

    expect(files.map(({ name }) => name)).toEqual(
      expect.arrayContaining([
        "records",
        "word-caps",
        "github-snapshot",
        "agent-stats",
        "issue-drafts",
        "handoffs",
        "reports",
      ]),
    );

    expect(await first.listAgents()).toContainEqual(
      expect.objectContaining({
        name: "claude",
        shellVariable: "CLAUDECODE",
      }),
    );

    for (const part of ["agents-file", "rules", "backlog", "claude-settings"]) {
      await expect(
        first.installSetup(project, { part, choices: ["unoffered"] }),
      ).rejects.not.toThrow("no setup part");
    }
  });
});
