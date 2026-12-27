import type { HostCheck } from "#metalbrain/runtimes/ports/HostCheck.ts";

/**
 * The checks metalbrain's hook events call, filled by the runtime's harness. Hook
 * commands load the checks only on the events calling one, and each check loads
 * its own code when called, so the other events keep the hook's cold start.
 */
export interface HostChecks {
  /**
   * SubagentStart: marks the started subagent's run as running.
   */
  readonly startRun: HostCheck;
  /**
   * Stop and SubagentStop: records the stopped agent's run.
   */
  readonly recordRun: HostCheck;
  /**
   * PreToolUse, blocking: denies a tool call the host's guards refuse, and
   * records what a dispatched agent's shell call starts from.
   */
  readonly guardToolUse: HostCheck;
  /**
   * PostToolUse on shell calls: records the files the call changed.
   */
  readonly settleShellCall: HostCheck;
  /**
   * PostToolUse: notices a shell output past the host's output limit.
   */
  readonly limitOutput: HostCheck;
  /**
   * PostToolUse on file edits: suggests the host's lint fixes for the edited file.
   */
  readonly lintEdit: HostCheck;
  /**
   * Stop, blocking: refuses a gated agent's first stop when the files its run
   * changed fail the host's gate.
   */
  readonly gateStop: HostCheck;
}
