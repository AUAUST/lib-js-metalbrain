---
"@auaust/metalbrain": minor
---

- Add `@auaust/metalbrain/instructions/form`, which defines sections, rules, skills and agents as plain data over Markdown texts holding `{{name}}` slots and regions, renders them, lists what they read and checks a definition against its texts; sync does not install them yet
- Add `metalbrainFacts` to `@auaust/metalbrain/facts/constants`, the facts such a definition may name, and `compassOption` and `syncCommand` to the facts metalbrain renders from
- Change! the `agents.instructions` slot to version 2.0, whose entries are such definitions: a package states `{ version: "2.0", entries }`, and one stating a bare list is still read, with a notice asking to update it
  Migrate:
  1. In a tool reading the slot's entries itself, take a former entry from `former`, beside its `kind` and `name`.
  2. In a package contributing in version 2.0, require this release as peer: the sync of a former release fails on it.
- Change `sync` to leave out, with a warning naming the package to update, a package whose instructions are written in a version of that slot it does not read, and alone an instruction holding a part it does not know
