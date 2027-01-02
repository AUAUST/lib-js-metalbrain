---
"@auaust/metalbrain": minor
---

- Remove! the exports of the Git, records and planning instruction texts, `rules/git.md`, `rules/attribution.md`, `rules/no-attribution.md`, `rules/agent-records.md`, `rules/backlog.md`, `rules/debt.md`, `rules/word-caps.md`, `rules/github.md`, `rules/issue-drafts.md`, `sections/backlog.md`, `skills/curation.md`, `skills/depop.md`, `skills/planning.md`, `skills/walking.md`, `skills/consultant.md`, `shared/foreign-checkouts.md`, `shared/worktree-dispatch.md` and `shared/issue-tree.md`, whose `@reference` markers resolve as before
  Migrate: where a module or test imports or resolves one of these files, read the installed instruction instead; markers need no change
