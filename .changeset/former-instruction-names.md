---
"@auaust/metalbrain": minor
---

- Add `formerNames` on an instruction to what `sync` follows: installed files referencing a former name move to the current one instead of being removed, its word cap with them, and `readings` and `readers` of any package reach it
- Change! `updateInstructionFiles` of `@auaust/metalbrain/runtimes` to need `instructionFiles` in its `agents`
  Migrate: Pass the resolved `agents`, or the globs of the project's instruction files.
- Change! `settleWordCaps` of `@auaust/metalbrain/instructions` to need the instruction registry, whose former names it follows
  Migrate: Pass as its third argument the registry `createInstructionRegistry` gives.
