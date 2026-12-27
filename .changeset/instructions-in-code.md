---
"@auaust/metalbrain": minor
---

- Add `@auaust/metalbrain/instructions/form`, which defines sections, rules, skills and agents as plain data over Markdown texts holding `{{name}}` slots and regions, renders their documents, lists what they read and checks a definition against its texts; sync installs them beside those written with markers
- Add `metalbrainFacts` to `@auaust/metalbrain/facts/constants`, the facts such a definition may name
- Change! `createMetalbrainFacts` to require `compassOption` and `syncCommand`, which instructions name
  Migrate: In a tool calling it, pass where its project states the Compass and the command after `pnpm` updating its instructions.
- Change! the `agents.instructions` slot to version 2.0, whose entries are such definitions: a package states `{ version: "2.0", entries }`, and one stating a bare list is still read, with a notice asking to update it
  Migrate:
  1. In a tool reading the slot's entries itself, take a former entry from `former`, beside its `kind` and `name`.
  2. In a package contributing in version 2.0, require this release as peer: the sync of a former release fails on it.
- Change `sync` to leave out, with a warning naming the package to update, a package whose instructions are written in a version of that slot it does not read, and alone an instruction holding a part it does not know, or naming an unknown fact, document or extension
- Add `findContributionViolations` to `@auaust/metalbrain/commands`, with which a package checks in its own tests what it contributes in code, naming itself, its root and the packages it refers to
- Add entries of kind `document` to that slot, which publish a document any package's definitions read or place by package and name, installed only where read: beside a skill, or in `.claude/shared/` for a section, rule or agent with a body of its own; two that would install as one file, or one filled in two ways, are refused
- Add metalbrain's shared documents to those published by name, such as `review` of `@auaust/metalbrain`, for definitions to read or place
- Change `agents rules add` to install the documents a rule reads with it
- Change `sync` to remove from `.claude/shared/` the blocks of a package's shared texts no installed instruction reads there
- Add `name` and `extensions` to the packages a host states metalbrain, whether each extension a package declares is active, which definitions test; without them, their conditions on it are false
- Add `instructionFiles` to `createFragmentRenderer`, the files where a document's readers are looked for when a definition tests whether it installs; without it, every active reader counts
- Add `text`, `describe` and `listSupporting` to registered instructions and `renderText` to `FragmentRenderer`, which answer alike for both forms
  Migrate:
  1. In a tool reading a registered instruction's file at `source` itself, render its `text` with `renderText` and take its title and description from `describe`.
