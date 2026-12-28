import type {
  FragmentRenderer,
  InstructionRegistry,
  UnreadContribution,
} from "#instructions";
import type { Filesystem } from "#project/files";
import type { FragmentSources } from "#project/profile";
import type { Workspace } from "#project/workspace";
import type { AgentRuntime, HookRoots, ResolvedAgents } from "#runtimes";
import type { SourceOption } from "#workflows/commands/types/SourceOption.ts";

/**
 * What installing a project's rules and skills reads.
 */
export interface InstructionInputs {
  readonly workspace: Workspace;
  readonly filesystem: Filesystem;
  readonly agents: ResolvedAgents;
  readonly fragments: FragmentSources;
  readonly instructions: InstructionRegistry;
  /**
   * What packages contribute that is left out unread.
   */
  readonly unread: readonly UnreadContribution[];
  readonly renderer: FragmentRenderer;
  readonly runtimes: readonly AgentRuntime[];
  readonly roots: HookRoots;
  /**
   * The host's command applying a changed option to the instruction files.
   */
  readonly syncCommand: string;
  /**
   * Where the project sets the option `name`, as messages say it.
   */
  describeOption(name: SourceOption): string;
}
