---
"@auaust/metalbrain": patch
---

- Add the contributors `@auaust/metalbrain/records` and `@auaust/metalbrain/git`, holding the instructions on records and on Git, which `listContributors` of `hosting/v1` now lists, so that a host tool can offer or decline them
- Change the rule `debt` to load once a file is read, rather than at start, in projects stating no `codeFiles`
- Remove the rule `debt` from projects whose `codeFiles` is an empty list: a sync deletes it, and the rule `agent-records` cites it only where it is installed
- Change the documents installed beside a defined skill to keep the reference of their own package and path, instead of one named after the skill
