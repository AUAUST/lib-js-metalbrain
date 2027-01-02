---
"@auaust/metalbrain": minor
---

- Remove! the exports of the Git instruction texts, `rules/git.md`, `rules/attribution.md`, `rules/no-attribution.md`, `shared/foreign-checkouts.md` and `shared/worktree-dispatch.md`, whose `@reference` markers resolve as before
  Migrate: where a module or test imports or resolves one of these files, read the installed instruction instead; markers need no change
