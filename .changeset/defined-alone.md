---
"@auaust/metalbrain": minor
---

- Remove! the exports of every instruction text, `rules/*.md`, `sections/*.md`, `skills/*.md` and `shared/*.md`, whose `@reference` markers resolve as before
  Migrate: where a module or test imports or resolves one of these files, read the installed instruction instead; markers need no change
