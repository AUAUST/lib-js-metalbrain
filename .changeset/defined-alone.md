---
"@auaust/metalbrain": minor
---

- Remove! the exports of the Git and records instruction texts, `rules/git.md`, `rules/attribution.md`, `rules/no-attribution.md`, `rules/agent-records.md`, `rules/backlog.md`, `rules/debt.md`, `rules/word-caps.md`, `sections/backlog.md`, `skills/curation.md`, `skills/depop.md`, `shared/foreign-checkouts.md` and `shared/worktree-dispatch.md`, whose `@reference` markers resolve as before
  Migrate: where a module or test imports or resolves one of these files, read the installed instruction instead; markers need no change
