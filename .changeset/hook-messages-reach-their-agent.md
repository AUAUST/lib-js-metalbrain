---
"@auaust/metalbrain": patch
---

- Fix the output limit notice and the lint messages of an edit reaching the main session instead of the subagent whose call caused them: Claude Code now waits for both checks, once `sync` has rewritten its settings
- Fix a git command in syntax the checks cannot read, such as zsh-only expansions, passing unchecked in a project whose host sets no trap on `git`
- Add the type `InstructionContribution` to `@auaust/metalbrain/instructions`, and `source` to the type of the findings `loadFindings` gives, naming what each concerns
- Add the facts and prices of Claude Opus 5.6 and Claude Sonnet 5.6, so their runs have a cost
