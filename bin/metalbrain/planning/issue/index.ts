import {
  argument,
  command,
  commandMount,
  option,
  type CommandDeclaration,
} from "@auaust/extendo";
import { helpNotes } from "@auaust/extendo/help";

import { createPart } from "#bin/metalbrain/planning/issue/part";
import type { CommandHost } from "#workflows/commands";

/**
 * Declares the issue commands, whose actions ask `host` once they run.
 */
export function createIssue(host: CommandHost): CommandDeclaration {
  return command({
    name: "issue",
    description: "Read, search, comment on and close published issues, and create or edit them through local drafts.",
    subcommands: [
      command({
        name: "read",
        aliases: ["show", "view"],
        description: "Print a published issue, from a copy at most 5 minutes old: its metadata, then its body or only the sections named.",
        arguments: [
          argument({
            name: "ref",
            description: "the issue: `123`, `<repo>.123`, `<owner>/<repo>#123` or its URL",
          }),
          argument({
            name: "sections",
            description: "sections or planning logs to print alone, such as `Context` or `Re-split log`",
            optional: true,
            variadic: true,
          }),
        ],
        options: [
          option({
            name: "comments",
            type: "boolean",
            description: "also print its comments, each with its id and file",
            default: false,
          }),
          option({
            name: "notes",
            type: "boolean",
            description: "print the struck notes of removed entries, otherwise only their numbers",
            default: false,
          }),
          option({
            name: "tree",
            type: "boolean",
            description: "also print its open sub-issues at any depth, closed ones in one line each",
            default: false,
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/planning/issue/actions/read.ts");

          return run.bind(undefined, host);
        },
      }),
      command({
        name: "search",
        description: "Search a repository's issues on GitHub, one line each: number, state, type, title, labels, parent and gist.",
        arguments: [
          argument({
            name: "query",
            description: "query in GitHub's issue search syntax, such as `cache in:title label:CLI`; defaults to every issue",
            optional: true,
          }),
        ],
        options: [
          option({
            name: "state",
            type: "string",
            placeholder: "state",
            description: "state of the issues to search",
            choices: ["open", "closed", "all"],
            default: "open",
          }),
          option({
            name: "repo",
            type: "string",
            placeholder: "repo",
            description: "registered repository to search, by short or full name; defaults to the current one",
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/planning/issue/actions/search.ts");

          return run.bind(undefined, host);
        },
      }),
      command({
        name: "create",
        description: "Write a new issue's draft, `.ai/issues/new-<slug>.draft.md`, with its type's manifest and body skeleton.",
        arguments: [
          argument({
            name: "type",
            description: "issue type, by meaning or GitHub name, such as `task`",
          }),
        ],
        options: [
          option({
            name: "slug",
            type: "string",
            placeholder: "slug",
            description: "draft's name, holding a letter; defaults to `<type>-<k>` with the first free `k`",
          }),
          option({
            name: "repo",
            type: "string",
            placeholder: "repo",
            description: "registered repository to create the issue in, by short or full name; defaults to the current one",
          }),
          option({
            name: "parent",
            type: "string",
            placeholder: "ref",
            description: "parent whose draft lists it: `new-<slug>`, or a claimed issue such as `123`",
          }),
          option({
            name: "after",
            type: "string",
            placeholder: "ref",
            description: "sub-issue of --parent to place it after, in the same forms; defaults to last",
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/planning/issue/actions/create.ts");

          return run.bind(undefined, host);
        },
      }),
      command({
        name: "claim",
        description: "Write published issues to `.ai/issues/<ref>.draft.md`, to edit there, marking the current repository's `Drafting`.",
        arguments: [
          argument({
            name: "refs",
            description: "the issues, each as `123`, `<repo>.123`, `<owner>/<repo>#123` or its URL",
            variadic: true,
            separator: ",",
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/planning/issue/actions/claim.ts");

          return run.bind(undefined, host);
        },
      }),
      commandMount({
        name: "update",
        aliases: ["edit"],
        origin: "#bin/metalbrain/planning/issue/update.ts",
        async load() {
          const {
            default: declare,
          } = await import("#bin/metalbrain/planning/issue/update.ts");

          return declare(host);
        },
      }),
      createPart(host),
      command({
        name: "check",
        description: "Check drafts against their type's contract, or issues without a draft for readiness, with sub-issues and blockers.",
        arguments: [
          argument({
            name: "refs",
            description: "drafts as `new-<slug>`, or issues as `123`, `<repo>.123`, `<owner>/<repo>#123` or their URL",
            variadic: true,
            separator: ",",
          }),
        ],
        options: [
          option({
            name: "for",
            type: "string",
            placeholder: "role",
            description: "agent a published issue must be ready for",
            choices: ["worker", "debugger"],
            default: "worker",
          }),
          option({
            name: "checkout",
            type: "string",
            placeholder: "checkout",
            description: "checkout whose commits closing issues count, beside the current one's: `<repo>=<directory>[@<ref>]`",
            default: [],
            multiple: true,
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/planning/issue/actions/check.ts");

          return run.bind(undefined, host);
        },
      }),
      command({
        name: "publish",
        description: "Check drafts as one set, then write them all to GitHub, merged with its changes since their claim, and delete them.",
        arguments: [
          argument({
            name: "refs",
            description: "drafts as `new-<slug>`, or claimed issues such as `123`",
            variadic: true,
            separator: ",",
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/planning/issue/actions/publish.ts");

          return run.bind(undefined, host);
        },
      }),
      command({
        name: "comment",
        description: "Comment on a published issue, or replace one of its comments with --edit.",
        arguments: [
          argument({
            name: "ref",
            description: "the issue: `123`, `<repo>.123`, `<owner>/<repo>#123` or its URL",
          }),
        ],
        options: [
          option({
            name: "body",
            type: "string",
            placeholder: "text",
            description: "the comment's body",
          }),
          option({
            name: "body-file",
            type: "string",
            placeholder: "file",
            description: "a file holding the comment's body, `-` for stdin",
          }),
          option({
            name: "edit",
            type: "string",
            placeholder: "id",
            description: "id of the comment to replace, as `read --comments` prints it",
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/planning/issue/actions/comment.ts");

          return run.bind(undefined, host);
        },
      }),
      command({
        name: "close",
        description: "Close a published issue that has no local draft; close a drafted one through its draft's `state`.",
        annotations: [
          helpNotes({
            consider: "Only when no commit's `Closes` line will, or the issue cannot wait for it to reach the default branch.",
          }),
        ],
        arguments: [
          argument({
            name: "ref",
            description: "the issue: `123`, `<repo>.123`, `<owner>/<repo>#123` or its URL",
          }),
        ],
        options: [
          option({
            name: "reason",
            type: "string",
            placeholder: "reason",
            description: "why the issue closes; `duplicate` takes --duplicate-of",
            choices: ["completed", "not planned", "duplicate"],
            default: "completed",
          }),
          option({
            name: "duplicate-of",
            type: "string",
            placeholder: "ref",
            description: "the issue it duplicates, in the same forms",
          }),
          option({
            name: "comment",
            type: "string",
            placeholder: "text",
            description: "a comment to post before closing",
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/planning/issue/actions/close.ts");

          return run.bind(undefined, host);
        },
      }),
      command({
        name: "release",
        description: "Remove `Drafting` from the current repository's issues whose draft was deleted unpublished.",
        arguments: [
          argument({
            name: "refs",
            description: "the issues, such as `123`",
            variadic: true,
            separator: ",",
          }),
        ],
        async action() {
          const {
            default: run,
          } = await import("#bin/metalbrain/planning/issue/actions/release.ts");

          return run.bind(undefined, host);
        },
      }),
    ],
  });
}
