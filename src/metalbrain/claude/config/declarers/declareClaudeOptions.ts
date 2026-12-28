import { array, boolean, picklist, string } from "valibot";

import { declare, declareObject, unset } from "@auaust/nexus/options";

import {
  defaultSubagentCacheTtl,
  subagentCacheTtls,
} from "#metalbrain/claude/constants";

/**
 * Declares the options Claude Code alone understands, for a host to compose into
 * its config beside those of every runtime.
 */
export function declareClaudeOptions({
  settingsDefault = "kept up to date once it exists",
}: {
  /**
   * What the host does with the settings file when the project states nothing,
   * in the words the option's description gives it.
   */
  readonly settingsDefault?: string;
} = {}) {
  return {
    claudeSettings: declare(boolean(), {
      description: [
        "Whether `.claude/settings.json` (hooks, permissions and attribution) is kept for a project that prefers Claude.",
        "`false` leaves it alone.",
      ],
      optional: unset(settingsDefault),
    }),
    claudePermissions: declareObject(
      {
        deny: declare(array(string()), {
          description: "Permission rules in Claude Code's own syntax, such as `Bash(git push *)`, added to those its settings deny.",
          optional: { value: [] },
        }),
      },
      {
        description: "The permissions written to Claude Code's settings.",
        optional: true,
      },
    ),
    subagentCacheTtl: declare(picklist(subagentCacheTtls), {
      description: [
        "Prompt cache lifetime of subagent requests, written to Claude Code's settings.",
        "`1h` keeps a subagent's cache across pauses over five minutes, at a higher write cost.",
      ],
      optional: { value: defaultSubagentCacheTtl },
    }),
  };
}
