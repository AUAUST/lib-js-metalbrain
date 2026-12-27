---
"@auaust/metalbrain": patch
---

- Fix `sync` failing on an instruction that names a file a checkout may lack, such as the run record of the `depop` skill or the scratchpad of `curation`; list a path that must exist although git ignores it in `citations.lasting`
