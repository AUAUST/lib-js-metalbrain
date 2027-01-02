# @auaust/metalbrain

## 0.9.0

### Minor Changes

- Remove! the exports of every instruction text, `rules/*.md`, `sections/*.md`, `skills/*.md` and `shared/*.md`, whose `@reference` markers resolve as before (df06425fe)
  - Migrate: where a module or test imports or resolves one of these files, read the installed instruction instead; markers need no change

### Patch Changes

- Change the lowest `@auaust/extendo` installed to 0.3.2, the first that `metalbrain guide` lists for building a command-line program (5bf74508e)
- Add installed packages stating when they help to `metalbrain guide`, those installed only through others included (8341bff8c)
- Add the `metalbrain` key of a package's `package.json`, as `{ "version": "1.0", "helps": "<when it helps>" }`, telling every project it is installed in when it helps (8341bff8c)
- Add `findHelpViolations` to `@auaust/metalbrain/instructions/check`, with which a package's tests check that statement (8341bff8c)
- Change the line of `AGENTS.md` on `metalbrain guide` to cover these packages, and install it where one exists without a guide (8341bff8c)

## 0.8.1

### Patch Changes

- Fix commands on records, and those of the logs a listed package declares, failing where only the host's `locateExport` finds the package's modules, as before its build (e7feabbc4)

## 0.8.0

### Minor Changes

- Add struck notes to issues: a fact, lead, assumption or decision removed from a published issue leaves `~~Moved to <part>~~`, `~~Merged into <part>~~` or, among facts and decisions, `~~Dropped because <why>~~` under its number, and a disproven lead or assumption stays as `~~<text>~~ <finding>`, each of 15 words at most and none counted in its section's limits (0ae9b8ef7)
- Add `--notes` to `planning issue read`, which otherwise prints of those notes only their numbers (0ae9b8ef7)
- Change! `planning issue publish` to refuse a draft that lost a numbered entry GitHub holds without its note, and the checks of drafts to refuse a struck entry of another form and a question or planning point cited by number (0ae9b8ef7)
  - Migrate: In each local draft, put the removed entry's note back under its number, and name the decision awaited by its subject.
- Change! the slot `agents.instructions` to read only definitions: a package stating a bare list, or the version `1.0`, is left out of the sync, a warning naming it and what to update (2b9dcd034)
  - Migrate: State `{ version: "2.0", entries }`, each entry written with `defineInstruction`, its `title`, `description` and `body` in code. Turn each block marker of its Markdown texts into a `{{name}}` slot, and delete their frontmatter.
- Remove! the types `AgentEntry`, `InstructionEntry`, `RuleEntry`, `SectionEntry` and `SkillEntry` from `@auaust/metalbrain/instructions` (2b9dcd034)
  - Migrate: Use `InstructionDefinition`, or `Extract<InstructionDefinition, { kind: "rule" }>` for one kind. In a project on `@auaust/engrenage` 0.37.0 to 0.39.1 type-checking library declarations (`skipLibCheck: false`), upgrade it to 0.40.0: theirs import `InstructionEntry`.
- Add `read` beside `show`, and `edit` beside `update`, to the backlog, every log and the top-level commands that hold them; `planning issue show` reads an issue as `read` does (a8144e551)
- Add the subject of a log entry as an argument of `add`, as in `metalbrain friction add 'git add' …`, beside `--subject` (a8144e551)
- Change! giving a backlog category or title both as an argument and as its option to fail even when both hold the same text, as a log subject does (a8144e551)
  - Migrate: Give it once, in either form.

### Patch Changes

- Add the `logs` config option, declaring logs of work, with the backlog's commands, or of observations beside metalbrain's own (26a40f13b)
- Add to a declaration `closing`, the events one of which `close --event` must name to close an entry, and for a log of work `groupsApart`, which refuses merging entries of different categories (26a40f13b)
- Add the `agents.logs` slot, where a package declares logs for the projects listing it (26a40f13b)
- Add a line on each declared log to the agent records rule, and the `declared-logs` fact holding those lines (26a40f13b)
- Add declared logs' files to those a stopping run may change unchecked, and to `listFiles` of `hosting/v1` when given a project (26a40f13b)
- Fix agent stats leaving out the entries of declared logs, and those moved from another log, that a brief's `Backlog:` lines name (db24d947c)
- Fix the help of work logs printing an error outside a project, stating the default word caps there (ae29caa72)
- Fix publishing again after a failure past a re-split refusing its `resplit` as needless: the refusal now says the reason is already logged (e8daa4fa7)
- Add `move`, moving entries to another log with their IDs, creation dates, taps and links (0c3223cce)
- Change every command taking an ID to find its entry in whichever log holds it, whatever the prefix (0c3223cce)
- Change relations and waits to name entries of any log (0c3223cce)
- Add `planning issue part`, whose `add`, `update`, `remove`, `disprove` and `move` change one numbered fact, lead, assumption or decision in an issue's draft, claiming the issue when it has none (cd04fbfe6)
- Add `planning issue update`, which changes the title, labels, fields, blocking issues, state and parent of an issue in the drafts concerned (cd04fbfe6)
- Change `planning issue publish` to merge by part: different sections or entries changed in the draft and on GitHub both survive, a new entry taking the next number free, and only the same part changed on both sides is refused (cd04fbfe6)
- Fix the reason of a re-split being lost when a publish fails after detaching sub-issues (cd04fbfe6)
- Change the issue instructions to have agents change numbered entries, metadata and parents by command, an entry of a published issue keeping its number once ended (78fa52cfc)
- Change the record instructions to have agents declare a log for entries of a nature none holds, name the event closing an entry, look entries up by ID in any log, and move misfiled ones with `metalbrain move` (78fa52cfc)
- Add to `planning issue update --parent`, for a published issue, every draft its publish needs: it claims the issue, those below it and what lists a changed segment, sets `resplit` from `--why`, and names the header line left to write (456cfb41e)
- Change the help of commands to state only what choosing and using each one takes, every description within 120 characters (d5a6bfff2)
- Change the help of the backlog and of each log to open with what its entries are for (4373754d5)

## 0.7.0

### Minor Changes

- Change! the package check and a project's sync to refuse its own instructions whose title holds over 8 words, or whose description holds over 100 for a skill or an agent, 30 for any other (eb4255c77)
  - Migrate: shorten each title and description the check names

### Patch Changes

- Change the shape skill to have workers, debuggers and reviewers commit their own finished work once the worktree gate passes, closing its issues; the session reviews it committed, and nothing is pushed until its findings are settled (8d9cdc80e)
- Change the depop skill to have reviewers commit their own fixes too (8d9cdc80e)
- Change the `missing` log to take each means the work needs that an agent scripts for one use, works out or around as none exists, or reaches only outside the sandbox; what it takes no longer goes to `friction` too (8d9cdc80e)
- Change the shared instructions to state that each brief dispatching an agent the project defines names its thoroughness level, which the dispatch hook already requires (8d9cdc80e)
- Add guides, entries of kind `guide` in version `2.2` of `agents.instructions`, by which a package or a project explains a recurring operation; sync installs none (f52521845)
- Add `metalbrain guide`, listing the guides reaching the project, each with when it helps, or printing the one named (f52521845)
- Add a line to the Implementation section pointing to that command, only in projects some guide reaches (f52521845)
- Change the instruction-writing skill to say when advice goes in a guide and what a guide holds (f52521845)
- Change the Instruction maintenance section to hold guides to the user's consent and the writer, as any agent instruction (f52521845)
- Add `checkRecords` to `hosting/v1`, checking a project's agent records alone without loading its instructions (4ca18eb30)
- Add `recordsCheckOnly` to each file `listFiles` answers, telling whether that check alone covers a change to it, and list the scratchpad (4ca18eb30)
- Change `checkProject` to report a backlog index that is unparsable or no longer matches its categories, as `checkRecords` does (4ca18eb30)
- Fix `scratch list` and the `scratch remove` preview counting `1 entries` (799305dae)
- Fix sync failing on a shared file installed beside a skill whose text holds `@shared-file` or `@skill-file` (b6751e8e2)
- Add the contributors `@auaust/metalbrain/records` and `@auaust/metalbrain/git`, holding the instructions on records and on Git, which `listContributors` of `hosting/v1` now lists, so that a host tool can offer or decline them (fbd93a229)
- Change the rule `debt` to load once a file is read, rather than at start, in projects stating no `codeFiles` (fbd93a229)
- Remove the rule `debt` from projects whose `codeFiles` is an empty list: a sync deletes it, and the rule `agent-records` cites it only where it is installed (fbd93a229)
- Change the documents installed beside a defined skill to keep the reference of their own package and path, instead of one named after the skill (fbd93a229)
- Fix the dispatch hook refusing a brief without a `Thoroughness:` line to an agent the project does not define, such as one built into Claude Code (82739302b)

## 0.6.7

### Patch Changes

- Change a command group run without a command, by a person at a terminal, to open a navigator that lists and searches its commands, fills in the chosen one's arguments and options, then runs it or prints its command line; agents, CI and pipes still get help and a failure (8cae676c0)
- Fix commits failing to sign after their whole gate ran in Claude Code's Bash sandbox: the shell guard refuses beforehand each `git commit` the sandbox would keep from the signing key, as one piped, chained, redirected to a file or run through `git -C`, and tells what to change (65712b997)
- Add `listContributors` to `hosting/v1`: a host tool registers the contributors metalbrain states itself, such as `@auaust/metalbrain/github`, so that a project can decline one, or one of its entries, in the host's own `extensions` (6722104d7)
- Change `metalbrain sync` to add `~/Library/pnpm/store` and `/private/tmp/pnpm-store-operation-locks-501` to `sandbox.filesystem.allowWrite` in `.claude/settings.json` where the project has a `pnpm-lock.yaml`, removing none, so that sandboxed installs can write pnpm's package store on macOS; an account whose user ID is not 501 adds its own lock directory (d0d5ba3ff)
- Add `claudePackageStore`, on by default, whose `false` declines those entries: a sandboxed command can alter the packages other projects install from that store (d0d5ba3ff)
- Add the `agents.sites` slot: a listed package states under `sites`, in its `./agents` export, the sites commands in Claude Code's Bash sandbox may reach, typed by `SiteContribution`, each entry with its `package` and a `name` unique within it, and a host tool opens it from `getContributionSlots` (02b3db1dd)
- Change `metalbrain sync` to add those sites, with `github.com` and `api.github.com`, to `sandbox.network.allowedDomains` in `.claude/settings.json`, removing none (02b3db1dd)
- Add `claudeSites`, whose `hosts` states the project's own sites and whose `contributed: false` declines the contributed ones: sandboxed commands can send what they read to each allowed site (02b3db1dd)

## 0.6.6

### Patch Changes

- Add `claudeLocalPorts`, off by default, whose `true` makes `metalbrain sync` let agents' commands open local ports in Claude Code's Bash sandbox: set it where tests start a server and fail there with `listen EPERM`. On macOS, the only system it affects, it also lets those commands reach every service on `localhost` (0eb6b1fba)

## 0.6.5

### Patch Changes

- Change `metalbrain sync` to turn on Claude Code's Bash sandbox in `.claude/settings.json`: agents' shell commands write only in the project and temporary folders, and signal no process outside; what the project sets under `sandbox` stays. To turn it off, set `sandbox.enabled` to `false` there. On each machine whose pnpm differs from the one a project pins, run `pnpm config set --global store-dir <store>` once, `<store>` being what `pnpm store path` prints outside the sandbox, without its trailing `/v<n>`: pnpm otherwise loses its store inside the sandbox, and each `pnpm` command fails after about 70 seconds (b920fed6a)
- Change the commands sync excludes from that sandbox, `git commit`, `gh` and the `metalbrain` ones reaching GitHub, Claude or its settings, to need a Bash call of their own: chained or piped, they stay inside, where `git add … && git commit …` fails to sign (b920fed6a)
- Add `claudeSandbox`, on by default, whose `false` makes sync leave the `sandbox` settings as found (b920fed6a)
- Change `metalbrain sync` to make Claude Code run agents' shell commands in Bash, setting `CLAUDE_CODE_SHELL` to `bash` under `env` in `.claude/settings.json` unless the project sets it: the first `bash` on `PATH` runs them, 3.2 on a macOS without another, and the aliases and functions of `.zshrc` no longer load. A session already open keeps its shell until restarted (a803b78bc)
- Add `claudeBash`, on by default, whose `false` makes sync leave the `env` settings as found (a803b78bc)
- Change the shell guard to let words starting with `=` through where Claude Code runs commands in Bash (a803b78bc)
- Fix the guards missing a command held in a variable or loop word that Bash splits, as in `c="kill -9 -1"; $c`, and `kill` signals left unquoted, as in `kill -$signal`: write `kill -"$signal"` (a803b78bc)
- Change how the shared instructions have agents run commands: written in POSIX sh for macOS's own tools, taken from their context or from help read whole, bounded in output, without `cd`, and each deletion, commit, sync, dispatch or GitHub command alone in its call. Every role grows by 142 words (7ce2ea556)
- Change the shared instructions to have agents run nothing for the load it creates, show a failure depending on timing by a test controlling it, and raise a time limit only for the test or hook measured to need it (7ce2ea556)
- Change the shared instructions to state the fields each record command takes, and to fill scratch copies with `metalbrain scratch create --from` (7ce2ea556)
- Add `metalbrain scratch create --from <directory>`, filling the copy with the files Git tracks or would track, cloned copy-on-write where the volume allows it (45da39f5e)
- Change `metalbrain scratch create` to refuse a volume with less than 10 GB free (45da39f5e)
- Change the shell guard to refuse a `kill` whose targets come from `xargs`, or from a variable the command does not assign from `$!` (4121bc135)

## 0.6.4

### Patch Changes

- Change what agents write for other agents: a point stays only when its reader would act wrongly or redo costly work without it (027118b60)
- Add the compaction note: told the session will be compacted, an agent ends on a short note of what the summary would lose, with nothing to paste back; resume prompts are for new sessions only (027118b60)
- Add assumptions beside facts and leads: a statement not read at its source is an assumption, however sure its author is (027118b60)
- Change report files to open with the work they serve and what deleting them would lose, to keep lasting findings in the records and backlog, read-only agents included, and to be deleted together when their work ends (027118b60)
- Change the walk record and a walk's final report to open with what was handled differently from the plan and what to check, in product terms (027118b60)

## 0.6.3

### Patch Changes

- Change the debugging skill to have a debugger read its instructions on `/depop` runs only when such a run dispatched it (c25d66a34)
- Add to the shared instructions when agents make a scratch copy of a project, and that they delete only their own, through `metalbrain scratch` (aa2e32f0b)
- Change the search for metalbrain's config outside a Git checkout to take the nearest one above, however far up, no longer the starting directory's alone (9012b8cbb)
- Fix the check before a run stops, which outside a Git checkout checked nothing: it covers the project's files the run edited, and says that those its shell commands changed are left out (9012b8cbb)
- Fix that same notice from a subagent, which only its own transcript showed: the main session's next hook tells it (9012b8cbb)
- Fix the check before resuming a subagent, which let any through when the agent's directory was in another project than its session (9012b8cbb)
- Fix `planning issue check` failing whole when an issue references a deleted one: it reports the reference as missing (9012b8cbb)
- Fix GitHub requests sent without a token when `GITHUB_TOKEN` is set empty: the `gh` login's token is used (9012b8cbb)
- Fix `gh issue new` and `gh issue ls`, which the checks on direct `gh` calls let through: they are refused as `gh issue create` and `gh issue list` are (9012b8cbb)
- Fix `agents hooks` finding no hook call when `CLAUDE_CODE_SESSION_ID` is set empty: it shows the latest session (9012b8cbb)

## 0.6.2

### Patch Changes

- Change issue checks, dispatches, claims, releases and publishes to read each issue in one GitHub request, plus one for each of its lists holding items, and every issue it references in one more, so checks no longer exhaust the hourly quota sessions share (f4616b1fb)
- Fix failures on GitHub's limits naming neither the limit nor its end: they state whether the hourly quota or the secondary limit refused the request and when it lifts, and no longer suggest a direct `gh` command or a missing permission (f4616b1fb)
- Change hooks to answer faster: a shell command no check applies to, and an output within the limit, load neither the project's config nor its host; run `metalbrain sync` for the hook commands to hold the output limit and when each check applies, and again after changing either, as `agents check` reports (042a2f098)
- Add the `listLintedEndings` host function, stating the endings of the files `lintEdit` reports on, so editing any other loads neither the config nor the host once `metalbrain sync` has written them (042a2f098)
- Change the message of a hook check that fails to name the check and its owner (042a2f098)
- Fix a subagent's shell command running `git status` twice after a failed one (042a2f098)
- Fix a notice on a subagent's shell command lost when recording what the command changes fails (042a2f098)
- Add `metalbrain agents hooks [session]`, showing where the time of each Claude Code hook call went: starting Node, metalbrain, the project's config, its host, and each command or request waited for, and the time, owner and outcome of each check it ran; `--all` lists the slowest calls and checks of every session, with the calls' causes (018c837d7)
- Add a notice to the user when a hook holds an agent past one second, the checks of its host and the commands they start left out, naming what took the time, once a session for each hook and cause; a subagent's is told at the main session's next hook (018c837d7)
- Add facts packages declare in `agents.instructions`, as entries of kind `fact` in version `2.1`, for their instructions to ask of a project (ae8c8bd50)
- Add the `facts` option, stating by package, then by fact, what the project's installed instructions hold (ae8c8bd50)
- Add the `instructions` option, stating the project's own agents, skills, rules and sections as a package's `./agents` export does, with the directory of their texts; sync installs, checks and removes them (966a8bcb9)
- Fix `backlog relocate` refusing an entry citing several moved files: each is relocated in turn, in any order (3cb0521c0)
- Add `metalbrain scratch create <parent>`, `list` and `remove <id>`: an agent creates its scratch copies through the command and removes only those it created, after a preview naming uncommitted files and commits found nowhere else (4796bf490)

## 0.6.1

### Patch Changes

- Fix sync stopping on an instruction too new for the installed metalbrain, whatever makes it unreadable: it is left out with a warning naming the package to update, what the package installed stays, and what else it contributes applies (56281263b)
- Fix planning commands and the dispatch guard failing on a transient GitHub or network failure (a2d2ee102)
- Change the check of contributed instructions to refuse a rule naming a reader neither metalbrain nor a package it names holds, giving the closest name (54c4b331d)

## 0.6.0

### Minor Changes

- Remove! the root entry and the entries `backlog`, `claude`, `commands`, `debt`, `facts`, `files`, `hooks`, `kinds`, `planning`, `records`, `runtimes` and `workspace` (518e8b472)
  - Migrate: In a tool, open `@auaust/metalbrain/hosting/v1` with `createSurfaceOpener` of `@auaust/nexus/surfaces`: `openProject` replaces `loadHostedSource`, `installSetup` the setup functions, `fillReference` the reference filler, and `findRelatedRecords` the record search. Run what only a command does through the `metalbrain` program.
- Remove! every `constants` entry (518e8b472)
  - Migrate: Call, from `@auaust/metalbrain/hosting/v1`, `listFiles` for the paths of metalbrain's files, `listGeneratedRules` for those of generated rules, `listAgents` for `ownAgents` and `getContributionSlots` for `instructionSlot`.
- Remove! with these entries the types of what the `host` option's functions take and answer, such as `HookGuards`, `CommentLister`, `BinaryTrap` and `LinkedCheckout` (518e8b472)
  - Migrate: Take each from `HostFunctions` of `@auaust/metalbrain/config`, as `HostFunctions["listComments"]`.
- Remove! from `@auaust/metalbrain/instructions` all but `defineInstruction`, `defineDocument`, their types, and the types of what a package contributes: `InstructionContribution`, `InstructionEntry` and the entry of each kind, `AgentRuleGenerator`, `GeneratedRule` and `DirectoryDescription` (518e8b472)
  - Migrate: A package contributing instructions keeps its imports. A tool takes the rest from `@auaust/metalbrain/hosting/v1`, as above.
- Remove! `loadConfig` from `@auaust/metalbrain/config`, with the types `MetalbrainConfig` and `MetalbrainOptions` (518e8b472)
  - Migrate: Open the project with `openProject` of `@auaust/metalbrain/hosting/v1`.
- Add the option `localFiles`, the files a project keeps local to a checkout, in place of metalbrain's own (4bf137986)
- Add the option `foreignDirectives`, the directives and line markers other tools own in instruction files, which sync leaves as they are (4bf137986)
- Add the option `claudePermissions`, whose `deny` lists permission rules added to those Claude Code's settings deny (4bf137986)
- Remove! `listLocalFiles` from the `host` option (4bf137986)
  - Migrate: State the whole list as `localFiles`, or a function computing it. It no longer receives metalbrain's own files, which the list replaces: a tool adds those `listFiles` of `@auaust/metalbrain/hosting/v1` marks `local`.
- Remove! `listDirectives` from the `host` option (4bf137986)
  - Migrate: State the names as `foreignDirectives`, or a function computing them.
- Remove! `listDeniedPermissions` from the `host` option (4bf137986)
  - Migrate: State the rules as `claudePermissions: { deny }`, or a function computing that object.
- Add rules generated by packages: a listed package states generators, versioned from `1.0`, as `{ name, load }` in its `./agents/rules` export, and a project turns one off by name under `agents.rules` (449b16f57)
- Remove! `listRuleGenerators` from the `host` option (449b16f57)
  - Migrate: Export the generators from `./agents/rules` of a package the project lists in `extensions`. `load` receives `{ root, rulesDirectory }` and answers what `generate` did.
- Remove! `listFillers` from the `host` option, with `bindAgentFillers`, `builtInFillers` and the type `AgentFiller` (449b16f57)
  - Migrate: Write the text in the instruction itself, defined with `defineInstruction`.
- Remove! `listFeatures` from the `host` option, with `ownFeatures` (449b16f57)
  - Migrate: List in `extensions` only the packages whose instructions apply.
- Change! the type `AgentRuleGenerator` to the generator a package contributes, no longer generic (449b16f57)

### Patch Changes

- Add the entry `./hosting/v1`, through which a tool opens a project, installs the setup it lacks, syncs its agent files, all or but the parts the tool writes itself, checks and reports on them, fills its references, and finds related records and disclosures; open it with `createSurfaceOpener` of `@auaust/nexus/surfaces`; the package's README states what it promises (295c4e429)
- Change an option metalbrain does not know, top-level or inside another, to be ignored with a warning naming the package to update when the config states a `host`; without one it is still refused (295c4e429)
- Fix sync deleting the instructions of a listed package whose contribution, or an entry of it, metalbrain cannot read: they stay as installed until it can (295c4e429)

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
