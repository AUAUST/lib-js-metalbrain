---
"@auaust/metalbrain": patch
---

- Fix `sync` removing the `merging` skill and `merger` agent of a project upgrading from before 0.3.0 without installing `reviewing` and `reviewer`: it moves them, their word caps included
  Migrate: Where a former upgrade already removed them, run `metalbrain agents skills add reviewing`, then restore the `agent:reviewer` and `skill:reviewing` word caps.
