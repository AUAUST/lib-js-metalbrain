import {
  argument,
  command,
  option,
  type CommandDeclaration,
} from "@auaust/extendo";

import type { HookHost } from "#metalbrain/commands";

/**
 * Declares the Claude Code hooks, whose checks ask `host` once they run.
 *
 * @effectful
 */
export function createClaude(host: HookHost): CommandDeclaration {
  return command({
    name: "claude",
    description: "Run the metalbrain Claude Code hooks.",
    subcommands: [
      command({
        name: "PreToolUse",
        description: "Store the start time of the tool call in Claude's PreToolUse payload from stdin, or with `guardToolUse`, deny it when the project's guards refuse it.",
        arguments: [
          argument({
            name: "check",
            description: "host check to run instead",
            optional: true,
            choices: ["guardToolUse"],
          }),
        ],
        options: [
          option({
            name: "when",
            type: "string",
            placeholder: "conditions",
            description: "JSON of the moments each answer of `guardToolUse` applies to, by event and name, read from the project when left out",
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/hook/claude/actions/preToolUse.ts");

          return run.bind(undefined, host);
        },
      }),
      command({
        name: "PostToolUse",
        description: "Log the tool call in Claude's PostToolUse payload from stdin, with its duration, output size and cost; instead, with `limitOutput`, notice a shell output past the project's output limit, or with `lintEdit`, suggest the info lint messages of the edited file.",
        arguments: [
          argument({
            name: "check",
            description: "host check to run instead",
            optional: true,
            choices: ["limitOutput", "lintEdit"],
          }),
        ],
        options: [
          option({
            name: "limit",
            type: "string",
            placeholder: "characters",
            description: "output limit of `limitOutput`, read from the project when left out",
          }),
          option({
            name: "when",
            type: "string",
            placeholder: "conditions",
            description: "JSON of the moments each answer of `lintEdit` applies to, by event and name, read from the project when left out",
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/hook/claude/actions/postToolUse.ts");

          return run.bind(undefined, host);
        },
      }),
      command({
        name: "SubagentStart",
        description: "Mark the started subagent as running under the main worktree's agent stats until its next stop, reading Claude's SubagentStart payload from stdin.",
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/hook/claude/actions/hostCheck.ts");

          return run(host, "startRun", "SubagentStart");
        },
      }),
      command({
        name: "Stop",
        description: "Record the stopped session's run under the main worktree's agent stats, with the runs it ended without a stop, reading Claude's Stop payload from stdin; instead, with `gateStop` from a gated agent's frontmatter, block its first stop when the uncommitted files its run changed fail the project's gate.",
        arguments: [
          argument({
            name: "check",
            description: "host check to run instead",
            optional: true,
            choices: ["gateStop"],
          }),
        ],
        async action(check) {
          const {
            default: run,
          } = await import("#bin/metalbrain/hook/claude/actions/stop.ts");

          return run(host, check);
        },
      }),
      command({
        name: "SubagentStop",
        description: "Record the stopped subagent's run under the main worktree's agent stats, reading Claude's SubagentStop payload from stdin.",
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/hook/claude/actions/hostCheck.ts");

          return run(host, "recordRun", "SubagentStop");
        },
      }),
      command({
        name: "thoroughness",
        description: "Warn the subagent in Claude's PreToolUse payload from stdin once its context outgrows the token limit of its thoroughness level.",
        options: [
          option({
            name: "level",
            type: "string",
            placeholder: "level",
            description: "thoroughness level of a brief naming no known Thoroughness: level",
            required: true,
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/hook/claude/actions/thoroughness.ts");

          return run.bind(undefined, host);
        },
      }),
    ],
  });
}
