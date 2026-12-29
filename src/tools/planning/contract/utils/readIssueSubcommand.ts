import { readShellText, type ShellWord } from "#foundation/shell";

const aliases: ReadonlyMap<string, string> = new Map([
  ["new", "create"],
  ["ls", "list"],
]);

/**
 * The `gh issue` subcommand `word` names, itself or by its alias.
 */
export function readIssueSubcommand(word: ShellWord | undefined): string {
  const name = word === undefined ? "" : readShellText(word);

  return aliases.get(name) ?? name;
}
