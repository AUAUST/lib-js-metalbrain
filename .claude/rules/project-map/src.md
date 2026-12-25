---
paths:
  - src/**
---

# Project map: src

```
src/  The published package, within the Compass.  (global roles: types constants.ts *.d.ts *.config.ts .config/*.ts tsconfig.json tsconfig.*.json)
├─ foundation/  #foundation/…  Primitives without project knowledge.
│  ├─ accessors  Compute an object's fields once, each on its first read.
│  ├─ blocks  Mark blocks in a text and fill their content.
│  ├─ comments  Read the comments of a text from the delimiters its caller gives.
│  ├─ config  Find, import and cache the config file of a tool named by its caller.
│  ├─ data  Resolve files shipped with the package, and find the packages a project has installed.
│  ├─ filesystem  Read, stage and write project files.
│  ├─ jsdoc  Parse, print and measure JSDoc blocks.
│  ├─ json  Read and edit JSON while preserving its formatting and comments, through jsonc-parser's edit API.
│  ├─ markdown  Parse Markdown structure: frontmatter, sections and prose; render Markdown tables.
│  ├─ modules  Load lazily imported modules, resolve the export they provide, and resolve specifiers through a manifest's `imports` map.
│  ├─ options  Declare and validate configuration options.
│  ├─ processes  Prepare external processes: their binary, their arguments and the lock keeping two from running at once.
│  ├─ references  Parse and render references to GitHub repositories, issues and local issue drafts, in every form they are written in.
│  ├─ shell  Parse shell commands into the simple commands they run, and quote words for them.
│  ├─ thrown  Report thrown values of any type as readable text.
│  └─ toml  Read and write TOML files as plain values, through confbox's parser and serializer.
├─ metalbrain/  #metalbrain/…  files < workspace < facts < records < * < git < instructions < runtimes < planning < claude < config < lint < commands  The agent layer the `metalbrain` commands serve: the facts instructions render from, agent records and their kinds, instruction files, runtime hooks and issue planning.
│  ├─ backlog*  The backlog record kind: its declaration, its categories and how its entries list.
│  ├─ claude*{checks hooks}  Metalbrain's Claude Code harness: the runtime it contributes, its files and frontmatter, headless client, settings sync and check, the runs recorded from its transcripts, and the hook checks with the port their host answers, over metalbrain's public surface and its own cheap hook core.
│  │  ├─ checks  The checks Claude Code's hook events run beyond the cheap hook core: the guards of tool calls, the output limit, the lint notice, the recording of runs and the choice of the stops gated, over a host answering facts and gating stops, each loaded only when called.
│  │  └─ hooks  Claude Code's cheap hook core: read its payloads and transcripts, log each tool call, share the reports agents write in worktrees, check subagents' thoroughness and write hook outputs, loading only Node builtins, metalbrain's hook core and the facts it ships.
│  ├─ commands*  The host answering metalbrain's commands and hooks, from the source a config states a project through.
│  ├─ config*  Metalbrain's own config file: its definer, its options with their defaults, and its loading, none read from the project's other files.
│  ├─ debt*  The debt record: the `@debt` marker a comment opens with, the statement it states, and the listing of a project's markers from the comments its host reads.
│  ├─ facts*  The manifest instructions render from: the config values agents need, word caps and output limit, and the sources of instruction fragments.
│  ├─ files*  The port through which metalbrain reads and writes the project's files, and the path helpers it needs.
│  ├─ git  What metalbrain reads of a Git repository itself: Git's own output, the lines a checkout changed, and the paths its ignore rules or .gitignore patterns keep from other checkouts.
│  ├─ hooks*  The cheap core any harness's hooks share: thoroughness limits and warnings, model facts and prices, and the main worktree lookup, loading only Node builtins and the facts it ships so hooks fire cheaply.
│  ├─ instructions*{builtins{agents skills}}  The instruction registry of sections, rules, skills and agents built-ins and extensions register, and the instruction files: parse them, resolve their references and render their fragments and generated frontmatter, check their citations, readings, named files, table cells and word caps, and hint at mechanical defects in their prose.
│  │  └─ builtins{agents skills}  The built-in instruction entries: metalbrain's own sections, rules, skills and agents.
│  │     ├─ agents  The built-in agent entries, each naming the skill body it shares.
│  │     └─ skills  The built-in skill entries, each valuing the documents and rules its readers read.
│  ├─ kinds*  Every record kind together: the kind an entry ID or a kind name names, how each kind's entries print on one line and the namespace check across kinds.
│  ├─ lint*  Metalbrain's ESLint plugin: the rules holding files to the formats metalbrain defines, the packs grouping them and their types.
│  ├─ logs{lookup}  The friction, discarded, pending, missing and instruction-lapse record kinds, each one YAML file, over the cheap kind lookup.
│  │  └─ lookup  Find a log kind by name from its declaration alone, so command declarations read the kinds without loading the record core.
│  ├─ planning*{issues/{api contract drafts host labels reads writes} options}  Plan work as GitHub issues: the planning sheet, the instructions of planning agents, the options it acts on, whether a brief's issues and drafts are ready, and the namespace reading, checking and writing issues.
│  │  ├─ issues/  host < api < labels < contract < reads < writes < drafts  GitHub issues: what planning needs from its host, API access, repository labels, the issue contract, issue reads, direct writes and local drafts.
│  │  │  ├─ api  Reach GitHub's API: token, repositories and requests.
│  │  │  ├─ contract  Parse, fetch and check issues against the issue contract, including direct `gh` issue reads and writes.
│  │  │  ├─ drafts  Read, check and publish local issue drafts.
│  │  │  ├─ host  What planning needs from its host: the workspace, planning options, word caps, cache directory, reporter, the port settling writes, and the reader of Git.
│  │  │  ├─ labels  Compare a repository's labels with the declared ones, sync them and prune the undeclared ones.
│  │  │  ├─ reads  Read issues of registered repositories: the local cache, its freshness, gists, sections and searches.
│  │  │  └─ writes  Write issues of registered repositories outside drafts: comments and closing.
│  │  └─ options  Declare the options planning acts on: whether it runs, the registered repositories and the issue contract's names.
│  ├─ records*{matching time}  The record core: the kind contract, its YAML store, entry IDs, creation times, taps, schema and word-cap checks, ranked search, the paths a text cites, and the generated index.
│  │  ├─ matching  Match and rank text against queries: the query tree, swappable matchers and field-weighted ranking.
│  │  └─ time  Read points in time from durations back from a reference time and from ISO 8601 dates and date-times.
│  ├─ runtimes*  Agent runtimes, whatever the harness: the port a harness fills, the instruction files installed, updated, filled and checked in its directories, agent runs and their stats, dispatch environments, hook payload checks and the ports hosts fill, over the cheap hook core.
│  └─ workspace*  The workspace agents work in: its root, its files, the directory holding metalbrain's state and the agents working there.
└─ nexus/  #nexus/…  The extension registry each host instantiates with its own slots.
   └─ extensions  The extension registry each host instantiates with its own extension shape, slot map and activation: collect its extensions, check their ownership and order their contributions.
```
