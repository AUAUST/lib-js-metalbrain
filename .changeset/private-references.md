---
"@auaust/metalbrain": minor
---

- Change! `github.repositories` to state each repository's visibility
  Migrate: Write each entry as `{ repository: "<owner>/<repo>", visibility: "private" | "public" }`, the current repository included. Where `@auaust/engrenage` feeds the config, its 0.34.0 states them: upgrade both together.
- Change! record writes, `createBacklogCategory` and `PlanningHost` to take a disclosure policy
  Migrate: Pass `createDisclosurePolicy(source)` as `disclosure`, and as the last argument of `createBacklogCategory`; return `visibilities` from a `ProjectSource`'s `loadGithub`.
- Secure issue drafts, comments, `gh issue` writes and records of a public repository against references to a private one
