import type { ReferenceContext } from "#foundation/references";
import type { ClaudeProject } from "#harnesses/claude/ports/ClaudeProject.ts";
import type { AnyHookAnswer } from "#hooks";
import type { BacklogEntryCheck } from "#runtimes";
import type { Directory, File } from "#types";

/**
 * What the Claude Code hook checks ask their host, each answer loading its code
 * only when asked, as hooks run on every tool call.
 */
export interface ClaudeHost {
  /**
   * Every answer to the events of a run, in the order they are asked.
   */
  loadAnswers(): Promise<readonly AnyHookAnswer[]>;
  /**
   * The checkout holding `directory`, `undefined` outside any.
   */
  findCheckout(
    directory: Directory,
  ): Promise<{ readonly root: Directory } | undefined>;
  /**
   * The counterpart of `directory` in the main worktree of its repository, itself
   * when it sits in no linked worktree.
   */
  resolveMainWorktree(directory: Directory): Promise<Directory>;
  /**
   * What tells one state of each uncommitted file of `checkout` from another,
   * by its path in it.
   */
  stampChanges(checkout: Directory): Promise<Readonly<Record<File, string>>>;
  /**
   * Whether Git signs the commits made in `directory`, `false` where
   * there is none.
   */
  signsCommits(directory: Directory): Promise<boolean>;
  /**
   * The context issue references resolve in at `root`.
   */
  loadReferences(root: Directory): Promise<ReferenceContext>;
  /**
   * What tells the backlog entries a brief names.
   */
  loadBacklogEntryCheck(): Promise<BacklogEntryCheck>;
  /**
   * The project a hook runs in, from any `directory` it holds.
   */
  loadProject(directory: Directory): Promise<ClaudeProject>;
}
