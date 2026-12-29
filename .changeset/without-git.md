---
"@auaust/metalbrain": patch
---

- Change the search for metalbrain's config outside a Git checkout to take the nearest one above, however far up, no longer the starting directory's alone
- Fix the check before a run stops, which outside a Git checkout checked nothing: it covers the project's files the run edited, and says that those its shell commands changed are left out
- Fix that same notice from a subagent, which only its own transcript showed: the main session's next hook tells it
- Fix the check before resuming a subagent, which let any through when the agent's directory was in another project than its session
- Fix `planning issue check` failing whole when an issue references a deleted one: it reports the reference as missing
- Fix GitHub requests sent without a token when `GITHUB_TOKEN` is set empty: the `gh` login's token is used
- Fix `gh issue new` and `gh issue ls`, which the checks on direct `gh` calls let through: they are refused as `gh issue create` and `gh issue list` are
- Fix `agents hooks` finding no hook call when `CLAUDE_CODE_SESSION_ID` is set empty: it shows the latest session
