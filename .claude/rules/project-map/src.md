---
paths:
  - src/**
---

# Project map: src

```
src/  The published package, within the Compass.  (global roles: types constants.ts *.d.ts *.config.ts .config/*.ts tsconfig.json tsconfig.*.json)
├─ foundation/  #foundation/…  Primitives without project knowledge.
│  ├─ blocks  Mark blocks in a text and fill their content.
│  ├─ data  Find files shipped with the package, and the packages a project has installed.
│  ├─ filesystem  Read, stage and write project files.
│  ├─ json  Read and edit JSON while preserving its formatting and comments, through jsonc-parser's edit API.
│  ├─ markdown  Parse Markdown structure: frontmatter, sections and prose; render Markdown tables.
│  ├─ modules  Load lazily imported modules and resolve the export they provide.
│  ├─ references  Parse and render references to GitHub repositories, issues and local issue drafts, in every form they are written in.
│  ├─ shell  Parse shell commands into the simple commands they run, and quote words for them.
│  ├─ thrown  Report thrown values of any type as readable text.
│  └─ validation  Validate data against a schema, naming each issue, and the schemas of paths and globs.
└─ metalbrain/  #metalbrain/…  files < workspace < profile < texts < hooks < instructions < runtimes < claude < records < * < git < scratch < planning < config < lint < commands < hosting  The agent layer the `metalbrain` commands and the tools hosting metalbrain serve: the profile instructions render from, agent records and their kinds, instruction files, runtime hooks, the scratch copies agents make, issue planning and the versioned entry of those tools.
   ├─ backlog  The backlog record kind: its declaration, its categories and how its entries list.
   ├─ claude{checks hooks}  Metalbrain's Claude Code harness: the runtime it contributes, its files and frontmatter, headless client, settings sync and check, the runs recorded from its transcripts, and the hook checks with the port their host answers, over metalbrain's public surface and its own cheap hook core.
   │  ├─ checks  The checks Claude Code's hook events run beyond the cheap hook core: the guards of tool calls, the output limit, the lint notice, the recording of runs, the files each run changed and the choice of the stops gated, over a host answering facts and gating stops, each loaded only when called.
   │  └─ hooks  Claude Code's cheap hook core: read its payloads and transcripts, log each tool call, share the reports agents write in worktrees, check subagents' thoroughness and write hook outputs, loading only Node builtins, metalbrain's hook core and the facts it ships.
   ├─ commands{contributions*}  The host answering metalbrain's commands and hooks, from the source a config states a project through.
   │  └─ contributions*  The check a package runs in its own tests on the instructions it contributes.
   ├─ config*  Metalbrain's own config file: its definer, its options with their defaults, and its loading, none read from the project's other files.
   ├─ debt  The debt record: the `@debt` marker a comment opens with, the statement it states, and the listing of a project's markers from the comments its host reads.
   ├─ files  The port through which metalbrain reads and writes the project's files, and the path helpers it needs.
   ├─ git{worktrees}  What metalbrain reads of a Git repository itself: Git's own output, the lines a checkout changed, and the paths its ignore rules or .gitignore patterns keep from other checkouts; its worktrees part, apart from the rest, locates checkouts.
   │  └─ worktrees  Where a checkout and its main worktree are, read from Git's files without running it, loading only Node builtins and the cheap hook core, as every hook asks it.
   ├─ github  Own the options a project states under `github`, as declared and resolved: the current and registered repositories, the owners, the labels, whether planning runs, and the issue contract's names with what each means.
   ├─ hooks  The cheap core any harness's hooks share: the events of an agent's run and how answers to them apply and combine, thoroughness limits and warnings, and model facts and prices, loading only Node builtins and the facts it ships so hooks fire cheaply.
   ├─ hosting*  The versioned functions a tool runs metalbrain through on a project it hosts, declaring all it calls on what that tool hands in.
   ├─ instructions{builtins{agents documents skills} form* slots}  The instruction registry of sections, rules, skills and agents built-ins and extensions register, and the instruction files: parse them, resolve their references and render their fragments and generated frontmatter, check their citations, readings, named files, table cells and word caps, and hint at mechanical defects in their prose.
   │  ├─ builtins{agents documents skills}  The built-in instruction entries: metalbrain's own sections, rules, skills and agents.
   │  │  ├─ agents  The built-in agent entries, each naming the skill body it shares.
   │  │  ├─ documents  The documents metalbrain publishes by name to the definitions of every package.
   │  │  └─ skills  The built-in skill entries, each valuing the documents and rules its readers read.
   │  ├─ form*  The form instructions are defined in, with the types of what a package contributes: plain data filling the slots and regions of Markdown texts, rendered to the Markdown agents read, valued for its readings and checked against its texts.
   │  └─ slots  The extension slots packages fill with instructions and rule generators: the version of each contract, the shape its entries are checked against, and where a listed package states them.
   ├─ kinds  Every record kind together: the kind an entry ID or a kind name names, how each kind's entries print on one line and the namespace check across kinds.
   ├─ lint*  Metalbrain's ESLint plugin: the rules holding files to the formats metalbrain defines, the packs grouping them and their types.
   ├─ logs{lookup}  The friction, discarded, pending, missing and instruction-lapse record kinds, each one YAML file, over the cheap kind lookup.
   │  └─ lookup  Find a log kind by name from its declaration alone, so command declarations read the kinds without loading the record core.
   ├─ planning{issues/{api contract drafts host labels reads writes}}  Plan work as GitHub issues: the planning sheet, the instructions of planning agents, whether a brief's issues and drafts are ready, and the namespace reading, checking and writing issues.
   │  └─ issues/  host < api < labels < contract < reads < writes < drafts  GitHub issues: what planning needs from its host, API access, repository labels, the issue contract, issue reads, direct writes and local drafts.
   │     ├─ api  Reach GitHub's API: token, repositories and requests.
   │     ├─ contract  Parse, fetch and check issues against the issue contract, including direct `gh` issue reads and writes.
   │     ├─ drafts  Read, check and publish local issue drafts.
   │     ├─ host  What planning needs from its host: the workspace, planning options, word caps, cache directory, reporter, the port settling writes, and the reader of Git.
   │     ├─ labels  Compare a repository's labels with the declared ones, sync them and prune the undeclared ones.
   │     ├─ reads  Read issues of registered repositories: the local cache, its freshness, gists, sections and searches.
   │     └─ writes  Write issues of registered repositories outside drafts: comments and closing.
   ├─ profile  The project's profile, what it tells the instructions rendered for it: the config values agents need, word caps and output limit, and the sources of instruction fragments.
   ├─ records{ids matching time}  The record core: the kind contract, its YAML store, entry IDs, creation times, taps, schema and word-cap checks, ranked search and the generated index.
   │  ├─ ids  Recognise and read the IDs of record entries.
   │  ├─ matching  Match and rank text against queries: the query tree, swappable matchers and field-weighted ranking.
   │  └─ time  Read points in time from durations back from a reference time and from ISO 8601 dates and date-times.
   ├─ runtimes  Agent runtimes, whatever the harness: the port a harness fills, the instruction files installed, updated, filled and checked in its directories, agent runs and their stats, dispatch environments, hook payload checks and the ports hosts fill, over the cheap hook core.
   ├─ scratch  The scratch copies agents make: the record proving which session created each, what one holds that exists nowhere else, and the removal refusing any it cannot prove.
   ├─ texts  What bounds the texts agents write: the findings on their word caps, the paths they may cite and the repositories they may name.
   └─ workspace  The workspace agents work in: its root, its files, the directory holding metalbrain's state and the agents working there.
```
