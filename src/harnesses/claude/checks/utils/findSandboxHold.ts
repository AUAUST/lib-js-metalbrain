import {
  readShellLiteral,
  readShellText,
  type ShellCommand,
  type ShellRedirect,
} from "#foundation/shell";
import { isExcludedCommand } from "#harnesses/claude/checks/utils/isExcludedCommand.ts";

const quotedOrComment = /'[^']*'|"(?:\\[\s\S]|[^"\\])*"|(?<=^|\s)#.*$/gm;

const compound = /(?:^|[\n!&(;|])\s*(?:\(|(?:case|for|if|select|until|while)\s)/;

function isDuplication({ operator, target }: ShellRedirect) {
  return (
    /[<>]&$/.test(operator) &&
    /^(?:\d+|-)$/.test(readShellLiteral(target) ?? "")
  );
}

// @debt Claude Code documents only some shapes it holds: quoted backticks, `$(` and braces were seen held on 2.1.358 alone, so a later release may let them out
/**
 * What in `source`, which runs `commands`, makes Claude Code keep it in
 * its sandbox although `patterns` exclude the commit it holds, `undefined`
 * for nothing known.
 */
export function findSandboxHold(
  source: string,
  commands: readonly ShellCommand[],
  patterns: readonly string[],
): string | undefined {
  const code = source.replaceAll(quotedOrComment, (text) => {
    return text.startsWith("#") ? "" : text;
  });

  if (/`|[$<>]\(|(?<!\$)\{/.test(code)) {
    return "a backtick, substitution or brace, even quoted: write such a message to a file first and pass it with `-F <file>`";
  }

  if (compound.test(code.replaceAll(quotedOrComment, ""))) {
    return "a subshell or control-flow block";
  }

  if (commands.some(({ redirects }) => !redirects.every(isDuplication))) {
    return "a redirection other than `2>&1`";
  }

  if (commands.some(({ assignments }) => assignments.length > 0)) {
    return "a variable assignment";
  }

  const held = commands
    .map(({ words }) => words.map(readShellText).join(" "))
    .find((text) => !isExcludedCommand(text, patterns));

  if (held !== undefined) {
    return /^(?:\S*\/)?git(?:\s+-\S.*)?\s+commit(?:\s|$)/s.test(held)
      ? "a path or an option before `commit`, as in `git -C <checkout> commit`: drop it for the checkout the call runs in; no sandboxed form signs in another"
      : `\`${held.split(/\s/, 1)[0] ?? held}\` in the same call: run it in a call of its own`;
  }
}
