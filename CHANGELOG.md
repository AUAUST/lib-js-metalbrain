# @auaust/metalbrain

## 0.3.0

### Minor Changes

- Add the `depop` skill, which works through a project's backlog for hours: it sorts the entries, has groups of them fixed and reviewed, and reports what changed and what waits on the user (aa7c693e9)
- Change the instructions to have agents state on a backlog entry what it waits on, name the changes deserving a second look, commit work briefed without an issue, and hand work of another repository over as a resume prompt (aa7c693e9)
- Change! the `merger` agent to `reviewer` and its `merging` skill to `reviewing`, which seek defects, then cleanup, then simplification, and no longer need GitHub planning; `agents stats` keeps past runs under `merger` (aa7c693e9)
  - Migrate:
    1. In `.config/metalbrain/word-caps.json`, rename `agent:merger` to `agent:reviewer`, `skill:merging` to `skill:reviewing`.
    2. Rename `merger`, `skills/merging` in your own instructions and `readers`.
    3. Rename held `merger/review-*` branches to `reviewer/review-*`.
    4. Sync.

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
