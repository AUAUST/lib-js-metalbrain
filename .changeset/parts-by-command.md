---
"@auaust/metalbrain": patch
---

- Add `planning issue part`, whose `add`, `update`, `remove`, `disprove` and `move` change one numbered fact, lead, assumption or decision in an issue's draft, claiming the issue when it has none
- Add `planning issue update`, which changes the title, labels, fields, blocking issues, state and parent of an issue in the drafts concerned
- Change `planning issue publish` to merge by part: different sections or entries changed in the draft and on GitHub both survive, a new entry taking the next number free, and only the same part changed on both sides is refused
- Fix the reason of a re-split being lost when a publish fails after detaching sub-issues
