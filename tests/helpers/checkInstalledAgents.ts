import type { ExecutableAnswer } from "@auaust/extendo/executables";

import { withClaudeVersion } from "#tests/helpers/withClaudeVersion.ts";
import { checkProjectAgents, type ProjectSource } from "#workflows/commands";

/**
 * What `checkProjectAgents` finds in the project of `source`, with `answer` in
 * place of the Claude Code client.
 */
export async function checkInstalledAgents(
  source: ProjectSource,
  answer?: ExecutableAnswer,
) {
  return withClaudeVersion(() => {
    return checkProjectAgents(source);
  }, answer);
}
