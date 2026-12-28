---
"@auaust/metalbrain": patch
---

- Change hooks to answer faster: a shell command no guard applies to, and an output within the limit, load neither the project's config nor its host; run `metalbrain sync` for the hook commands to hold the output limit and the host's trap words, and again after changing either, as `agents check` reports
- Fix a subagent's shell command running `git status` twice after a failed one
