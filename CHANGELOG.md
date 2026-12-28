# @auaust/metalbrain

## 0.5.1

### Patch Changes

- Change `metalbrain --help` to print the whole contract of the program and its direct subcommands only, deeper commands in overview: ask help at a group for its options, or `--output json` for every contract (d1431ee32)
- Change help below the program's root to print the contract asked for first, naming the run options after it (d1431ee32)
- Fix help stating an option conflict only on one of its two options (d1431ee32)
- Fix help of one `backlog` command loading every backlog command: it answers sooner (d1431ee32)
- Fix the output limit notice and the lint messages of an edit reaching the main session instead of the subagent whose call caused them: Claude Code now waits for both checks, once `sync` has rewritten its settings (4fc5b570f)
- Fix a git command in syntax the checks cannot read, such as zsh-only expansions, passing unchecked in a project whose host sets no trap on `git` (4fc5b570f)
- Add the type `InstructionContribution` to `@auaust/metalbrain/instructions`, and `source` to the type of the findings `loadFindings` gives, naming what each concerns (4fc5b570f)
- Add the facts and prices of Claude Opus 5.6 and Claude Sonnet 5.6, so their runs have a cost (4fc5b570f)
- Add `describeOption` to the `host` option, telling where the project sets an option the host states itself, so that messages such as "Skills need `preferred`" name that place instead of metalbrain's own config (ea1a43640)
- Change a host function metalbrain does not know from an error to a warning of `sync` and `agents check`, naming metalbrain to update, a misspelling to check, or the host to update where metalbrain dropped the function (80db1a351)
- Add `package` to the `host` option and `false` as the answer of each of its functions: once the host names its package, `sync` and `agents check` warn of the functions it neither gives nor sets to `false`, naming that package to update (80db1a351)
- Fix a configuration or host that cannot be used turning off the shell traps needing neither, and the record of the files an agent's shell calls change (80db1a351)
- Change the message of a hook that could not run all its checks to tell how to repair it (80db1a351)
- Fix a run recorded without its issue or thoroughness giving no reason (80db1a351)

## 0.5.0

### Minor Changes

- Add `defineInstruction` and `defineDocument` to `@auaust/metalbrain/instructions`, with their types, which define sections, rules, skills, agents and the documents they share as plain data over Markdown texts holding `{{name}}` slots and regions; sync installs them beside those written with markers (cfb88dd59)
- Add the facts such a definition may name, of the package `@auaust/metalbrain`: `compass`, `compass-option`, `sync-command`, `owners`, `word-caps`, `agent-limits` and `code-files` (cfb88dd59)
- Change! `createMetalbrainFacts` to require `compassOption` and `syncCommand`, which instructions name (cfb88dd59)
  - Migrate: In a tool calling it, pass where its project states the Compass and the command after `pnpm` updating its instructions.
- Change! the `agents.instructions` slot to version 2.0, whose entries are such definitions: a package states `{ version: "2.0", entries }`, and one stating a bare list is still read, with a notice asking to update it (cfb88dd59)
  - Migrate:
    1. In a tool reading the slot's entries itself, take a former entry from `former`, beside its `kind` and `name`.
    2. In a package contributing in version 2.0, require this release as peer: the sync of a former release fails on it.
- Change `sync` to leave out, with a warning naming the package to update, a package whose instructions are written in a version of that slot it does not read, and alone an instruction holding a part it does not know, or naming an unknown fact, document or extension (cfb88dd59)
- Add `@auaust/metalbrain/instructions/check`, whose `findContributionViolations` lets a package check in its own tests what it contributes in code, naming itself, its root and the packages it refers to (cfb88dd59)
- Add entries of kind `document` to that slot, which publish a document any package's definitions read or place by package and name, installed only where read: beside a skill, or in `.claude/shared/` for a section, rule or agent with a body of its own; two that would install as one file, or one filled in two ways, are refused (cfb88dd59)
- Add metalbrain's shared documents to those published by name, such as `review` of `@auaust/metalbrain`, for definitions to read or place (cfb88dd59)
- Change `agents rules add` to install the documents a rule reads with it (cfb88dd59)
- Change `sync` to remove from `.claude/shared/` the blocks of a package's shared texts no installed instruction reads there (cfb88dd59)
- Add `name` and `extensions` to the packages a host states metalbrain, whether each extension a package declares is active, which definitions test; without them, their conditions on it are false (cfb88dd59)
- Add `instructionFiles` to `createFragmentRenderer`, the files where a document's readers are looked for when a definition tests whether it installs; without it, every active reader counts (cfb88dd59)
- Add `text`, `describe` and `listSupporting` to registered instructions and `renderText` to `FragmentRenderer`, which answer alike for both forms (cfb88dd59)
  - Migrate:
    1. In a tool reading a registered instruction's file at `source` itself, render its `text` with `renderText` and take its title and description from `describe`.

### Patch Changes

- Change reading a project's `github` options to load no issue code, which makes each command reading them start faster (420461a6b)
- Remove the unused dependencies `confbox` and `@standard-schema/spec` (420461a6b)
- Fix `sync` removing the `merging` skill and `merger` agent of a project upgrading from before 0.3.0 without installing `reviewing` and `reviewer`: it moves them, their word caps included (ff324c216)
  - Migrate: Where a former upgrade already removed them, run `metalbrain agents skills add reviewing`, then restore the `agent:reviewer` and `skill:reviewing` word caps.
- Fix a gated agent waiting on, or refused over, uncommitted files its run never changed: a run that changed nothing in the checkout, or only agent records, reports, handoffs and issue drafts, stops at once (3d8886174)
- Add `files` to the run the `checkStop` guard receives: the absolute paths of the uncommitted files that run changed through its edits and shell calls (3d8886174)

## 0.4.0

### Minor Changes

- Change! config loading to refuse two config files differing only by extension, such as `metalbrain.js` beside `metalbrain.ts`, instead of silently reading the first (17ba73d50)
  - Migrate: Delete the file the error names that the project does not use.
- Change a field no instruction takes, in a listed package's entry, to be left out and named by `sync` and `agents check`, instead of being kept, or refused on an agent (17ba73d50)
- Change the errors on a package's instructions to name both packages, their versions and the one to update (17ba73d50)
- Add to what `sync` and `agents check` print the notices and warnings on extensions: former names still written, upgraded contributions, fields and keys ignored (17ba73d50)
- Add packages stating the version their instructions are written for, as `{ version, entries }`, and `formerNames` on an instruction, by which configs may still name it (17ba73d50)
- Add `instructionSlot` in `@auaust/metalbrain/instructions/constants`, the `agents.instructions` slot for another program to offer as metalbrain declares it (17ba73d50)
- Add `formerNames` on an instruction to what `sync` follows: installed files referencing a former name move to the current one instead of being removed, its word cap with them, and `readings` and `readers` of any package reach it (8307c5ee1)
- Change! `updateInstructionFiles` of `@auaust/metalbrain/runtimes` to need `instructionFiles` in its `agents` (8307c5ee1)
  - Migrate: Pass the resolved `agents`, or the globs of the project's instruction files.
- Change! `settleWordCaps` of `@auaust/metalbrain/instructions` to need the instruction registry, whose former names it follows (8307c5ee1)
  - Migrate: Pass as its third argument the registry `createInstructionRegistry` gives.
- Change! `loadConfig` to take the start directory alone, the config it gives stating its options' warnings in `findings()` (dbd6cb008)
  - Migrate: Drop the second argument of `loadConfig`, and print what `findings()` gives once the options are loaded where its reporter printed them.
- Change! `declareAgentOptions`, `declareClaudeOptions` and `declarePlanningOptions` to give declarations of `@auaust/nexus/options` (dbd6cb008)
  - Migrate: Compose them with `declareObject` of `@auaust/nexus/options`, and read them with its `readOptions`.
- Change! `ProjectSource` of `@auaust/metalbrain/commands` to need `loadFindings`, which `sync` and `agents check` print (dbd6cb008)
  - Migrate: Give each source you write yourself a `loadFindings` resolving to `{ key, severity, message }` entries, or to an empty list.
- Change! options taking an object, such as `wordCaps`, `github` or `github.repositories`, to refuse an empty array or a class instance instead of accepting it (dbd6cb008)
  - Migrate: Write each as a plain object, or leave it out when it states nothing.
- Change the errors on options to list each mistake as the config file, the option's whole path and the reason (dbd6cb008)
- Change the error on a config written for 0.1.0 to ask, for each repository, for its visibility and to name where to state it (dbd6cb008)
- Change the warnings on options, such as a list stating an item twice, to print once in `sync` and `agents check` alone, instead of in every command and hook (dbd6cb008)

### Patch Changes

- Fix `sync` failing on an instruction that names a file a checkout may lack, such as the run record of the `depop` skill or the scratchpad of `curation`; list a path that must exist although git ignores it in `citations.lasting` (1f6b71b03)
- Change the instructions to have agents keep code upgrading input written for a contract's former version while a known consumer needs it, and remove it once none does (eb3a4a6d6)

## 0.3.0

### Minor Changes

- Add the `depop` skill, which works through a project's backlog for hours: it sorts the entries, has groups of them fixed and reviewed, and reports what changed and what waits on the user (aa7c693e9)
- Change the instructions to have agents state on a backlog entry what it waits on, name the changes deserving a second look, commit work briefed without an issue, and hand work of another repository over as a resume prompt (aa7c693e9)
- Change! the `merger` agent to `reviewer` and its `merging` skill to `reviewing`, which seek defects, then cleanup, then simplification, and no longer need GitHub planning; `agents stats` keeps past runs under `merger` (aa7c693e9)
  - Migrate:
    1. In `.config/metalbrain/word-caps.json`, rename `agent:merger` to `agent:reviewer`, `skill:merging` to `skill:reviewing`.
    2. Rename `merger`, `skills/merging` in your own instructions and `readers`.
    3. Rename held `merger/review-*` branches to `reviewer/review-*`.
    4. Sync. Where it fails on the word cap of a text this package ships, `reviewer` and `reviewing` growing most, raise that cap in `.config/metalbrain/word-caps.json` to the word count the error gives, then sync again.

### Patch Changes

- Add `backlog wait` and `backlog unwait`, stating what an entry waits on, another entry included, and the reason or, on the user, the questions to answer (1ba848f25)
- Add `--takeable`, `--waits-on` and `--due` to `backlog list`, which shows what each entry waits on (1ba848f25)
- Add `backlog questions`, listing the questions entries wait for the user to answer (1ba848f25)
- Add `backlog relate`, `backlog unrelate` and `--related` on `backlog add`, naming entries to consider together, which `backlog close` lists (1ba848f25)

## 0.2.1

### Patch Changes

- Secure `github fetch`: unless the current repository is stated private, the snapshot and planning sheet no longer hold the labels of registered repositories not stated public; `planning issue publish` checks those against GitHub before writing (e916f9c37)
  - Migrate:
    1. In a repository not stated private that registers ones not stated public, run `metalbrain github fetch`.
    2. Sync.

## 0.2.0

### Minor Changes

- Change! `github.repositories` to state each repository's visibility (ead7de5f9)
  - Migrate: Write each entry as `{ repository: "<owner>/<repo>", visibility: "private" | "public" }`, the current repository included. Where `@auaust/engrenage` feeds the config, its 0.34.0 states them: upgrade both together.
- Change! record writes, `createBacklogCategory` and `PlanningHost` to take a disclosure policy (ead7de5f9)
  - Migrate: Pass `createDisclosurePolicy(source)` as `disclosure`, and as the last argument of `createBacklogCategory`; return `visibilities` from a `ProjectSource`'s `loadGithub`.
- Secure issue drafts, comments, `gh issue` writes and records of a public repository against references to a private one (ead7de5f9)

### Patch Changes

- Fix Claude Code's shell guard letting a `git`, `npx`, `sed` or other guarded command run unchecked when it cannot parse it: it refuses the command, asking for POSIX sh (6f9e57ded)

## 0.1.0

### Minor Changes

- Add! the `metalbrain` command, its modules at `@auaust/metalbrain/<path>` and its instruction texts (15d01720a)
  - Migrate: State the project in `.config/metalbrain.ts`, which every command reads.
