import {
  argument,
  command,
  option,
  type CommandDeclaration,
} from "@auaust/extendo";

import type { HookHost } from "#workflows/commands";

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
        description: "Record a tool call's start, from Claude's PreToolUse payload on stdin.",
        arguments: [
          argument({
            name: "check",
            description: "host check to run instead: `guardToolUse` denies the calls the project's guards refuse",
            optional: true,
            choices: ["guardToolUse"],
          }),
        ],
        options: [
          option({
            name: "when",
            type: "string",
            placeholder: "conditions",
            description: "JSON of the moments each `guardToolUse` answer applies to, by event and name; defaults to the project's",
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
        description: "Log a tool call's duration, output size and cost, from Claude's PostToolUse payload on stdin.",
        arguments: [
          argument({
            name: "check",
            description: "check to run instead: `limitOutput` flags long shell output, `lintEdit` suggests the edited file's info lint messages",
            optional: true,
            choices: ["limitOutput", "lintEdit"],
          }),
        ],
        options: [
          option({
            name: "limit",
            type: "string",
            placeholder: "characters",
            description: "output limit of `limitOutput`; defaults to the project's",
          }),
          option({
            name: "when",
            type: "string",
            placeholder: "conditions",
            description: "JSON of the moments each `lintEdit` answer applies to, by event and name; defaults to the project's",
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
        description: "Mark a subagent as running, from Claude's SubagentStart payload on stdin.",
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/hook/claude/actions/hostCheck.ts");

          return run(host, "startRun", "SubagentStart");
        },
      }),
      command({
        name: "Stop",
        description: "Record the stopped session's run, from Claude's Stop payload on stdin.",
        arguments: [
          argument({
            name: "check",
            description: "host check to run instead: `gateStop` blocks a gated agent's first stop while its changed files fail the gate",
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
        description: "Record the stopped subagent's run, from Claude's SubagentStop payload on stdin.",
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/hook/claude/actions/hostCheck.ts");

          return run(host, "recordRun", "SubagentStop");
        },
      }),
      command({
        name: "thoroughness",
        description: "Warn a subagent past its thoroughness level's token limit, from Claude's PreToolUse payload on stdin.",
        options: [
          option({
            name: "level",
            type: "string",
            placeholder: "level",
            description: "level of a brief naming no known one",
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
