import { array, boolean, picklist, string } from "valibot";

import { declare, declareObject, unset } from "@auaust/nexus/options";

import { sitePatternSchema } from "#foundation/validation/constants";
import {
  defaultSubagentCacheTtl,
  subagentCacheTtls,
} from "#harnesses/claude/constants";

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
        "Whether `.claude/settings.json` (hooks, permissions, sandbox, shell and attribution) is kept for a project that prefers Claude.",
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
    claudeSandbox: declare(boolean(), {
      description: [
        "Whether Claude Code's settings confine the shell commands agents run to its Bash sandbox, keeping what the project sets under `sandbox` itself.",
        "`false` leaves its `sandbox` settings as found.",
      ],
      optional: { value: true },
    }),
    claudeLocalPorts: declare(boolean(), {
      description: [
        "Whether that sandbox lets agents' commands listen on local ports, for projects whose tests start a server, keeping what the project sets for it under `sandbox` itself.",
        "It also lets them reach every service on this machine's `localhost`; it has an effect on macOS only.",
        "`false` leaves the setting as found.",
      ],
      optional: { value: false },
    }),
    claudeSites: declareObject(
      {
        contributed: declare(boolean(), {
          description: [
            "Whether the sites metalbrain's own tools and the packages `extensions` lists contribute are allowed.",
            "Any sandboxed command can send what it reads to an allowed site: `false` declines them all, `extensions` some of them, neither removing one already in the settings.",
          ],
          optional: { value: true },
        }),
        hosts: declare(array(sitePatternSchema), {
          description: "The project's own sites: hosts, or `*.example.com` for every host below a domain, each with an optional port.",
          optional: { value: [] },
        }),
      },
      {
        description: "The sites that sandbox lets agents' commands reach, added to those `sandbox.network.allowedDomains` of Claude Code's settings holds.",
        optional: true,
      },
    ),
    claudePackageStore: declare(boolean(), {
      description: [
        "Whether, in a project with a `pnpm-lock.yaml`, that sandbox lets agents' commands write pnpm's package store and its locks, which installs need, adding their macOS paths to those `sandbox.filesystem.allowWrite` of Claude Code's settings holds.",
        "Every project on the machine installs from that store: a sandboxed command can alter the packages others install.",
        "`false` adds neither, removing none already in the settings.",
      ],
      optional: { value: true },
    }),
    claudeBash: declare(boolean(), {
      description: [
        "Whether Claude Code's settings make it run agents' shell commands in the first `bash` on `PATH` instead of the user's shell, keeping a `CLAUDE_CODE_SHELL` the project sets under `env` itself.",
        "`false` leaves its `env` settings as found.",
      ],
      optional: { value: true },
    }),
    subagentCacheTtl: declare(picklist(subagentCacheTtls), {
      description: [
        "Prompt cache lifetime of subagent requests, written to Claude Code's settings.",
        "`1h` keeps a subagent's cache across pauses over five minutes, at a higher write cost.",
      ],
      optional: { value: defaultSubagentCacheTtl },
    }),
  };
}
