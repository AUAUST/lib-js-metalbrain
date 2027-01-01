---
"@auaust/metalbrain": patch
---

- Add `checkRecords` to `hosting/v1`, checking a project's agent records alone without loading its instructions
- Add `needsRecordsCheck` to `hosting/v1`, telling whether a change to given files calls for that check
- Add `recordsCheckOnly` to each file `listFiles` answers, telling whether no check but that one reads it, and list the scratchpad
