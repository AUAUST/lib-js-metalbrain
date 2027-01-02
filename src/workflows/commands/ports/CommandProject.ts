import type { ReferenceContext } from "#foundation/references";
import type { InstructionHint, LoadPlan } from "#instructions";
import type { Filesystem } from "#project/files";
import type { WordCaps } from "#project/profile";
import type { CitationPolicy } from "#project/texts";
import type {
  AgentCheckFinding,
  AgentCommit,
  AgentDispatch,
  AgentReport,
  AgentRuntime,
} from "#runtimes";
import type { DeclaredLabel } from "#tools/github";
import type { BriefHost } from "#tools/planning/agents";
import type { IssueCheckout, LinkedCheckout } from "#tools/planning/contract";
import type { SourceComment } from "#tools/records/debt";
import type { RecordKind, RecordWriteOptions } from "#tools/records/store";
import type { Directory } from "#types";
import type {
  AgentFileFailure,
  Guide,
  Helper,
  InstructionInputs,
  SourceOption,
} from "#workflows/commands/types";

/**
 * What metalbrain's commands read of a project and have done in it, each part
 * loaded only once a command needs it.
 */
export interface CommandProject extends BriefHost {
  /**
   * Absolute path the project's relative paths resolve against.
   */
  readonly root: Directory;
  /**
   * Reads the project's files, and holds the writes `settle` applies.
   */
  readonly filesystem: Filesystem;
  /**
   * Formats the pending writes, applies them and reports them.
   */
  settle(): Promise<void>;
  /**
   * Formats the pending writes, reports each as outdated and drops them, answering
   * whether there was any.
   */
  checkWrites(): Promise<boolean>;
  /**
   * Where the project sets the option `name`, as messages say it.
   */
  describeOption(name: SourceOption): string;

  /**
   * The `agents.wordCaps` option, its defaults applied.
   */
  loadWordCaps(): Promise<WordCaps>;
  /**
   * The `agents.outputLimit` option.
   */
  loadOutputLimit(): Promise<number>;
  /**
   * Which paths records and issue writes may cite.
   */
  loadCitations(): Promise<CitationPolicy>;
  /**
   * What an entry of `kind` is checked against.
   */
  loadRecordOptions(kind: RecordKind): Promise<RecordWriteOptions>;
  /**
   * The context the project's own issue references resolve in.
   */
  loadReferences(): Promise<ReferenceContext>;
  /**
   * The comments of the project's handwritten sources.
   */
  listComments(): Promise<readonly SourceComment[]>;

  /**
   * The checkouts whose commits count for the project's issues, those `named` as
   * `<repo>=<directory>[@<ref>]` included.
   */
  loadCheckouts(named?: readonly string[]): Promise<readonly IssueCheckout[]>;
  /**
   * The checkouts linked to the project, by package name.
   */
  loadLinkedCheckouts(): Promise<Readonly<Record<string, LinkedCheckout>>>;
  /**
   * The labels the project declares for its repository, by name.
   */
  loadLabels(): Promise<Readonly<Record<string, DeclaredLabel>>>;

  /**
   * What installing rules and skills reads.
   */
  loadInstructionInputs(): Promise<InstructionInputs>;
  /**
   * Stages every agent file the project calls for, `settings` creating the
   * harness settings when they are missing.
   */
  writeAgentFiles(options: { readonly settings: boolean }): Promise<void>;
  /**
   * Checks the agent files as staged, answering each check that failed, and
   * reports what needs no failure.
   */
  checkAgentFiles(): Promise<readonly AgentFileFailure[]>;
  /**
   * Renders the instruction files from their sources, writing those it changes.
   */
  renderInstructions(): Promise<void>;
  /**
   * The hints on the lines of the instruction files changed since the commit
   * `base`, or on every line without it.
   */
  hintInstructions(options: {
    readonly base?: string;
  }): Promise<readonly InstructionHint[]>;
  /**
   * The guides reaching the project, by name.
   */
  listGuides(): Promise<readonly Guide[]>;
  /**
   * The guide `name` reaching the project.
   *
   * @throws {Error} None has that name, naming those that exist.
   */
  findGuide(name: string): Promise<Guide>;
  /**
   * The installed packages stating when they help, those the project depends on
   * directly first, then by name.
   */
  listHelpers(): Promise<readonly Helper[]>;
  /**
   * What each preferred runtime stating its loads loads, by its name.
   */
  loadLoadPlans(): Promise<ReadonlyMap<string, LoadPlan>>;

  /**
   * The runtimes the project's agents may run in.
   */
  loadRuntimes(): Promise<readonly AgentRuntime[]>;
  /**
   * What is found in the integration of the preferred agents.
   */
  checkAgents(): Promise<readonly AgentCheckFinding[]>;
  /**
   * Reports what the project's options and extensions state that its user
   * may have to act on.
   */
  reportFindings(): Promise<void>;
  /**
   * Runs an agent headless in another checkout through the runtime `client`.
   */
  dispatchAgent(
    client: string,
    dispatch: Omit<AgentDispatch, "environment">,
  ): Promise<AgentReport>;
  /**
   * The directory agent runs are recorded in.
   */
  loadStatsDirectory(): Promise<Directory>;
  /**
   * The commits of the checkouts counting for the project's issues.
   */
  listCommits(): Promise<readonly AgentCommit[]>;
}
