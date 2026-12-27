---
"@auaust/metalbrain": patch
---

- Fix a gated agent waiting on, or refused over, uncommitted files its run never changed: a run that changed nothing in the checkout, or only agent records, reports, handoffs and issue drafts, stops at once
- Add `files` to the run the `checkStop` guard receives: the absolute paths of the uncommitted files that run changed through its edits and shell calls
