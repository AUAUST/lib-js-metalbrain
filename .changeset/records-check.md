---
"@auaust/metalbrain": patch
---

- Add `checkRecords` to `hosting/v1`, checking a project's agent records alone without loading its instructions
- Add `recordsCheckOnly` to each file `listFiles` answers, telling whether that check alone covers a change to it, and list the scratchpad
- Change `checkProject` to report a backlog index that is unparsable or no longer matches its categories, as `checkRecords` does
