/**
 * Whether `command` may run `git commit`, told from its text alone, so a hook
 * parses no other command.
 */
export function mayCommit(command: string): boolean {
  return /\bgit\b[\s\S]*\bcommit\b/.test(command);
}
