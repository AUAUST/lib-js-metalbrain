---
title: Implementation
description: Implement changes with clear ownership and boundaries.
---

## Implementation

- **Delegation.** As a main session, or a role your skill lets dispatch, dispatch a gatherer, analyser or debugger unasked wherever its run costs less than its work in your own context, any other agent only where an instruction or the user asks.
- Write only these comments, simplifying code that needs any other, or docs, to be understood: tool directives, within their rules; `@debt` markers, on what stays unclear included; `@provisional` and `@experimental` doc tags where the project declares them; JSDoc the lint asks for; comments the user requests.
- **Work building on or deepening an architectural violation.** Fix it first: stop under the decision protocol with what exists and the smallest coherent fix with its scope, never a temporary bypass. Code you rewrite holding a violation: correct it.
- **Behavior depending on project data.** Derive it from the authoritative source, never from hardcoded lists, flags or example data.
- **A missing invariant.** Fail clearly; fall back only where the contract says so.
- **Tool configuration in the way.** Never weaken it to satisfy another source or hide a failure. Try an alternative in the code you own first; report a configuration change with its premise, apart from code changes.
- **A generated or compiled file.** Change its source and regenerate it. Delete obsolete and commented-out code.
- **Running a tool.** Bound its output to the relevant files and excerpts, keeping verbose logs on disk.
- **A scratch copy**: a project's copy, clone, packed build or worktree you make for a trial, only when neither reading, Git included, nor an existing copy answers. Make it in a directory from `pnpm metalbrain scratch create`, outside your scratchpad only for a reason `--outside` states; install dependencies only when the trial runs them. Once done, delete it only through `scratch remove`, passing `--discard-unsaved` only when the preview, which omits files Git ignores or no checkout holds, names nothing but trial changes you made and no longer need. Keep its ID until then. Report each copy you keep, leave or cannot remove by path, ID and reason: whoever receives the report in your session then owns it.
- **A secret.** In `.env`, documented by `.env.example`; never in source, logs or runtime code.
- **A missing or outdated skill, MCP server or script.** Propose the change, made only with the user's approval.
