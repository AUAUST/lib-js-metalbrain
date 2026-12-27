---
"@auaust/metalbrain": minor
---

- Change! config loading to refuse two config files differing only by extension, such as `metalbrain.js` beside `metalbrain.ts`, instead of silently reading the first
  Migrate: Delete the file the error names that the project does not use.
- Change a field no instruction takes, in a listed package's entry, to be left out and named by `sync` and `agents check`, instead of being kept, or refused on an agent
- Change the errors on a package's instructions to name both packages, their versions and the one to update
- Add to what `sync` and `agents check` print the notices and warnings on extensions: former names still written, upgraded contributions, fields and keys ignored
- Add packages stating the version their instructions are written for, as `{ version, entries }`, and `formerNames` on an instruction, by which configs may still name it
- Add `instructionSlot` in `@auaust/metalbrain/instructions/constants`, the `agents.instructions` slot for another program to offer as metalbrain declares it
