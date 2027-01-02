import type { Reporter } from "@auaust/extendo/reports";

import type {
  AgentRuleGenerator,
  ContributedInstruction,
  LogDeclaration,
  PublishedDocument,
  UnreadContribution,
} from "#instructions";
import type { Filesystem } from "#project/files";
import type {
  ContributingPackage,
  MetalbrainPackage,
  PackageFacts,
} from "#project/profile";
import type { AgentRuntime } from "#runtimes";
import type { DeclaredLabel } from "#tools/github";
import type { PlanningOptions } from "#tools/planning/host";
import type { Directory, Globs } from "#types";
import type {
  ProjectFinding,
  SourceAgents,
  SourceOption,
} from "#workflows/commands/types";
import type { HookGuards, HostFunctions } from "#workflows/config";

/**
 * A project as its config states it, whichever config that is: all metalbrain
 * needs to answer its own commands and hooks there.
 */
export interface ProjectSource {
  /**
   * Absolute path the project's relative paths resolve against.
   */
  readonly root: Directory;
  /**
   * Reads the project's files, and holds the writes `flushWrites` applies.
   */
  readonly filesystem: Filesystem;
  /**
   * Formats the pending writes.
   */
  formatWrites(): Promise<void>;
  /**
   * Applies the pending writes without reporting them.
   */
  flushWrites(): Promise<void>;
  /**
   * Formats the pending writes, applies them and reports them.
   */
  settleWrites(): Promise<void>;
  /**
   * Formats the pending writes, reports each as outdated and drops them, answering
   * whether there was any.
   */
  checkWrites(): Promise<boolean>;
  /**
   * Where answers report what they skip or warn of.
   */
  readonly reporter: Reporter;
  /**
   * The command applying a changed option to the files generated from it.
   */
  readonly syncCommand: string;
  /**
   * The package shipping metalbrain's own texts.
   */
  readonly textPackage: MetalbrainPackage;
  /**
   * The answers only the program hosting metalbrain can give, its hooks' guards
   * coming from `SourceProvider` and its options' places from `describeOption`.
   */
  readonly host: Omit<HostFunctions, keyof HookGuards | "describeOption">;
  /**
   * Where the project sets the option `name`, as messages say it.
   */
  describeOption(name: SourceOption): string;
  /**
   * The options on agents, their defaults applied.
   */
  loadAgents(): Promise<SourceAgents>;
  /**
   * The options on GitHub, their defaults applied; `repository`, as `owner/repo`,
   * is the one at `root`, `undefined` when nothing states it, and `owners` are as
   * configured, `undefined` when they are not; `visibilities` are those stated,
   * by lowercase `owner/repo`.
   */
  loadGithub(): Promise<
    PlanningOptions & {
      readonly repository: string | undefined;
      readonly owners: readonly string[] | undefined;
      readonly labels: Readonly<Record<string, DeclaredLabel>>;
      readonly planning: boolean;
      readonly visibilities: ReadonlyMap<string, "private" | "public">;
    }
  >;
  /**
   * Globs of the project's code, on whose files the rules on code load;
   * `undefined` loads them whatever the file.
   */
  loadCodeFiles(): Promise<Globs | undefined>;
  /**
   * What packages contribute: those active, and every instruction contributed,
   * inactive and left out ones included.
   */
  loadContributions(): Promise<{
    readonly packages: readonly ContributingPackage[];
    readonly instructions: readonly ContributedInstruction[];
    /**
     * Every document they publish, none without it.
     */
    readonly documents?: readonly PublishedDocument[];
    /**
     * Every fact they declare, with what the project states of each,
     * none without it.
     */
    readonly facts?: PackageFacts;
    /**
     * What is left out of it unread, none without it.
     */
    readonly unread?: readonly UnreadContribution[];
  }>;
  /**
   * The words of the host's own shell traps, each once.
   */
  loadTrapWords(): Promise<readonly string[]>;
  /**
   * The rule generators active in the project, each with the package contributing
   * it, none for the project's own.
   */
  loadRuleGenerators(): Promise<
    readonly {
      readonly generator: AgentRuleGenerator;
      readonly contributor: string | undefined;
    }[]
  >;
  /**
   * The sites packages and metalbrain's own tools let sandboxed commands
   * reach, each once.
   */
  loadSites(): Promise<readonly string[]>;
  /**
   * The logs packages declare, each with the package declaring it.
   */
  loadContributedLogs(): Promise<
    readonly {
      readonly declaration: LogDeclaration;
      readonly contributor: string;
    }[]
  >;
  /**
   * What the project's options and extensions state that metalbrain accepts
   * though its user may have to act on it, each once.
   */
  loadFindings(): Promise<readonly ProjectFinding[]>;
  /**
   * Every runtime the project's agents may run in, metalbrain's own included.
   */
  loadRuntimes(): Promise<readonly AgentRuntime[]>;
}
