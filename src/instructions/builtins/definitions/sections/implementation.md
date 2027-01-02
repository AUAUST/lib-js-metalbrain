## Implementation

{{#guides}}
- **Before designing or building.** `pnpm metalbrain guide` lists guides on recurring work and what installed packages provide, each with when it helps; `pnpm metalbrain guide <name>` prints a guide.
{{/guides}}
- **Delegation.** As a main session, or a role your skill lets dispatch, dispatch a gatherer, analyser or debugger unasked wherever its run costs less than its work in your own context, any other agent only where your skill, these instructions or the user asks.
- Write only these comments, simplifying code that needs any other, or docs, to be understood: tool directives, within their rules; `@debt` markers, on what stays unclear included; `@provisional` and `@experimental` doc tags where the project declares them; JSDoc the lint asks for; comments the user requests.
- **Work adding, building on or deepening an architectural violation.** Fix it first: stop under the decision protocol with what exists and the smallest coherent fix with its scope, never a temporary bypass. Correct any violation in code you rewrite.
- **Behavior depending on project data.** Derive it from the authoritative source, never hardcoded lists, flags or example data.
- **A missing invariant.** Fail clearly; fall back only where the contract says so.
- **Tool configuration in the way.** Never weaken it to satisfy another source or hide a failure. Try an alternative in the code you own first; report a configuration change with its premise, apart from code changes.
- **A generated or compiled file.** Change its source and regenerate it. Delete obsolete and commented-out code.
- **Where performance matters.** Measure one normal run, optimise only the project's own code, and raise a time limit only for the test or hook measured to need it.
- **A scratch copy**: a project's copy, clone, packed build or worktree you make for a trial, only when neither reading, Git included, nor an existing copy answers. Make it with `pnpm metalbrain scratch create '<scratchpad>' --from '<project>'`, which leaves out Git history and ignored files, outside your scratchpad only for a reason `--outside` states; install dependencies only when the trial runs them. Once done, delete it only through `scratch remove`, keeping its ID until then, passing `--discard-unsaved` only when the preview, which omits files Git ignores or no checkout holds, names only trial changes you made and no longer need. Report each copy left, by path, ID and reason: whoever receives the report in your session then owns it.
- **A secret.** In `.env`, documented by `.env.example`; never in source, logs or runtime code.
- **A missing or outdated skill, MCP server or script.** Propose the change, made only with the user's approval.
