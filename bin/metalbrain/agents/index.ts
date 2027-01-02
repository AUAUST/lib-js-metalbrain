import {
  argument,
  command,
  option,
  type CommandDeclaration,
} from "@auaust/extendo";

import { createRules } from "#bin/metalbrain/agents/rules";
import { createSkills } from "#bin/metalbrain/agents/skills";
import { efforts } from "#runtimes/constants";
import type { CommandHost } from "#workflows/commands";

/**
 * Declares the commands managing the agent integration, whose actions ask
 * `host` once they run.
 */
export function createAgents(host: CommandHost): CommandDeclaration {
  return command({
    name: "agents",
    description: "Dispatch agents, report on their runs and hooks, and check, measure or install their instructions.",
    subcommands: [
      command({
        name: "check",
        description: "Check that hooks, settings and instructions reach agents, changing nothing.",
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/agents/actions/check.ts");

          return run.bind(undefined, host);
        },
      }),
      command({
        name: "dispatch",
        description: "Run an agent headless in another checkout, or resume its session, until it ends; print its session id and report.",
        arguments: [
          argument({
            name: "directory",
            description: "checkout to run the agent in",
          }),
        ],
        options: [
          option({
            name: "client",
            type: "string",
            placeholder: "runtime",
            description: "runtime running it, as `agents.runtimes` names it: your session's own unless the user asks for another",
            required: true,
          }),
          option({
            name: "agent",
            type: "string",
            placeholder: "name",
            description: "agent to start, as the checkout defines it",
            conflicts: ["resume"],
          }),
          option({
            name: "resume",
            type: "string",
            placeholder: "session",
            description: "session id an earlier dispatch printed",
            conflicts: ["agent"],
          }),
          option({
            name: "brief",
            type: "string",
            placeholder: "file",
            description: "file holding the brief, or the message for a resumed session",
            required: true,
          }),
          option({
            name: "effort",
            type: "string",
            placeholder: "level",
            description: "effort overriding the agent's own",
            choices: efforts,
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/agents/actions/dispatch.ts");

          return run.bind(undefined, host);
        },
      }),
      command({
        name: "hints",
        description: "Regenerate the instructions, then list possible prose defects in the lines changed since a base, never failing on them.",
        options: [
          option({
            name: "base",
            type: "string",
            placeholder: "commit",
            description: "commit to compare the working tree with",
            default: "HEAD",
            conflicts: ["all"],
          }),
          option({
            name: "all",
            type: "boolean",
            description: "check every line of every instruction file instead",
            default: false,
            conflicts: ["base"],
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/agents/actions/hints.ts");

          return run.bind(undefined, host);
        },
      }),
      command({
        name: "hooks",
        description: "Report where a session's hook calls and the checks they ran spent their time.",
        arguments: [
          argument({
            name: "session",
            description: "session id; defaults to the current session, else the latest recorded",
            optional: true,
          }),
        ],
        options: [
          option({
            name: "all",
            type: "boolean",
            description: "list the slowest calls and checks of every session, after each hook's times by cause",
            default: false,
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/agents/actions/hooks.ts");

          return run.bind(undefined, host);
        },
      }),
      command({
        name: "load",
        description: "Count the words the session, or an agent or skill, loads, by source and by when they load, as of the last sync.",
        options: [
          option({
            name: "agent",
            type: "string",
            placeholder: "name",
            description: "agent to report instead of the session",
            conflicts: ["skill"],
          }),
          option({
            name: "skill",
            type: "string",
            placeholder: "name",
            description: "skill the session runs, reported with what the session loads at start",
            conflicts: ["agent"],
          }),
          option({
            name: "path",
            type: "string",
            placeholder: "file",
            description: "file, from the current directory, whose path rules to add",
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/agents/actions/load.ts");

          return run.bind(undefined, host);
        },
      }),
      createRules(host),
      createSkills(host),
      command({
        name: "stats",
        description: "Report a session's agent runs by role and by agent, with their weighted token counts.",
        arguments: [
          argument({
            name: "session",
            description: "session id; defaults to the current session, else the latest recorded",
            optional: true,
          }),
        ],
        options: [
          option({
            name: "all",
            type: "boolean",
            description: "aggregate the runs of every session by role, model and day",
            default: false,
          }),
          option({
            name: "since",
            type: "string",
            placeholder: "date",
            description: "aggregate the runs started on or after this date by role, model and day",
          }),
          option({
            name: "outcome",
            type: "boolean",
            description: "aggregate the runs of every session, or those since --since, by hand-back outcome and by role with outcome",
            default: false,
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/agents/actions/stats.ts");

          return run.bind(undefined, host);
        },
      }),
    ],
  });
}
