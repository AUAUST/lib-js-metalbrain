---
paths:
  - src/**
---

# Project map: src

```
src/  foundation < project < hooks < instructions < runtimes < * < workflows  [isolated]  The published package, within the Compass.  (global roles: types constants.ts *.d.ts *.config.ts .config/*.ts tsconfig.json tsconfig.*.json)
├─ foundation/  #foundation/…  Primitives without project knowledge.
│  ├─ blocks  Mark blocks in a text and fill their content.
│  ├─ data  Find files shipped with the package, and the packages a project has installed.
│  ├─ filesystem  Resolve and compare paths, match them against globs, and read and write single files.
│  ├─ json  Read and edit JSON while preserving its formatting and comments, through jsonc-parser's edit API.
│  ├─ markdown  Parse Markdown structure: frontmatter, sections and prose; render Markdown tables.
│  ├─ modules  Load lazily imported modules and resolve the export they provide.
│  ├─ references  Parse and render references to GitHub repositories, issues and local issue drafts, in every form they are written in.
│  ├─ shell  Parse shell commands into the simple commands they run, and quote words for them.
│  ├─ thrown  Report thrown values of any type as readable text.
│  └─ validation  Validate data against a schema, naming each issue, and the schemas of paths, globs and sites.
├─ harnesses/  #harnesses/…  The agent programs metalbrain runs in, each raising the events of an agent's run and filling the ports of the core, without knowing any tool.
│  └─ claude{checks hooks}  Metalbrain's Claude Code harness: the runtime it contributes, its files and frontmatter, headless client, settings sync and check, the runs recorded from its transcripts, and the hook checks with the port their host answers, over metalbrain's public surface and its own cheap hook core.
│     ├─ checks  The checks Claude Code's hook events run beyond the cheap hook core: the guards of tool calls, the output limit, the lint notice, the recording of runs, the files each run changed and the choice of the stops gated, over a host answering facts and gating stops, each loaded only when called.
│     └─ hooks  Claude Code's cheap hook core: read its payloads and transcripts, log each tool call, share the reports agents write in worktrees, check subagents' thoroughness and write hook outputs, loading only Node builtins, the file helpers needing nothing else, metalbrain's hook core and the facts it ships.
├─ hooks  The cheap core any harness's hooks share: the events of an agent's run and how answers to them apply and combine, thoroughness limits and warnings, and model facts and prices, loading only Node builtins, the file helpers needing nothing else and the facts it ships so hooks fire cheaply.
├─ instructions{builtins{agents documents skills} form* slots}  The instruction registry of sections, rules, skills and agents built-ins and extensions register, and the instruction files: parse them, resolve their references and render their fragments and generated frontmatter, check their citations, readings, named files, table cells and word caps, and hint at mechanical defects in their prose.
│  ├─ builtins{agents documents skills}  The built-in instruction entries: metalbrain's own sections, rules, skills and agents.
│  │  ├─ agents  The built-in agent entries, each naming the skill body it shares.
│  │  ├─ documents  The documents metalbrain publishes by name to the definitions of every package.
│  │  └─ skills  The built-in skill entries, and their bodies, which the agents sharing one take as theirs.
│  ├─ form*  The form instructions are defined in, with the types of what a package contributes: plain data filling the slots and regions of Markdown texts, rendered to the Markdown agents read, valued for its readings and checked against its texts.
│  └─ slots  The extension slots packages fill with instructions, rule generators and the sites sandboxed commands may reach: the version of each contract, the shape its entries are checked against, and where a listed package states them.
├─ project/  #project/…  files < changes < workspace < profile < texts  The project agents work in, whatever tools it uses.
│  ├─ changes  The changes to the project's files, held until they are written, and what became of each.
│  ├─ files  The port through which metalbrain reads and writes the project's files.
│  ├─ profile  The project's profile, what it tells the instructions rendered for it: the config values agents need, word caps and output limit, and the sources of instruction fragments.
│  ├─ texts  What bounds the texts agents write: the findings on their word caps, the paths they may cite and the repositories they may name.
│  └─ workspace  The workspace agents work in: its root, its files, the directory holding metalbrain's state and the agents working there.
├─ runtimes  Agent runtimes, whatever the harness: the port a harness fills, the instruction files installed, updated, filled and checked in its directories, agent runs and their stats, dispatch environments, hook payload checks and the ports hosts fill, over the cheap hook core.
├─ tools/  #tools/…  git < github < *  [isolated]  What agents work with, each tool usable without the others but Git, and answering the events of an agent's run.
│  ├─ git{agents worktrees}  What metalbrain reads of a Git repository itself: Git's own output, the lines a checkout changed, and the paths its ignore rules or .gitignore patterns keep from other checkouts; its worktrees part, apart from the rest, locates checkouts.
│  │  ├─ agents  What Git gives agents: the instruction entries on commits and attribution, and the texts on working across checkouts and worktrees.
│  │  └─ worktrees  Where a checkout and its main worktree are, read from Git's files without running it, loading only Node builtins and the file helpers needing nothing else, as every hook asks it.
│  ├─ github  The GitHub repositories a project works with, whether or not work is planned in them: the options stating them, their owners and labels, access to GitHub's API, the committed snapshot and the label sync.
│  ├─ planning/  options < host < contract < reads < writes < drafts < agents  Work planned as GitHub issues: the options stating it, the issues read, checked, written and drafted, and what planning gives the agents working on them.
│  │  ├─ agents  What planning gives agents: its instruction entries, the planning sheet, and its answers to the events of a run, refusing issue writes that break the contract and briefs whose issues or drafts are not ready.
│  │  ├─ contract  Parse, fetch and check issues against the issue contract, including direct `gh` issue reads and writes.
│  │  ├─ drafts  Read, check and publish local issue drafts.
│  │  ├─ host  What planning needs from its host: the workspace, planning options, word caps, cache directory, reporter, the port settling writes, and the reader of Git beyond a checkout's repository.
│  │  ├─ options  The options of issue planning a project states under `github`, as declared: whether planning runs, and the issue contract's names with what each means.
│  │  ├─ reads  Read issues of registered repositories: the local cache, its freshness, gists, sections and searches.
│  │  └─ writes  Write issues of registered repositories outside drafts: comments and closing.
│  ├─ records/  store < * < kinds  What agents record in the project: its backlog, their logs and the debt marked in code.
│  │  ├─ agents  What records give agents: the instruction entries on the backlog, the agent logs and debt markers.
│  │  ├─ backlog  The backlog record kind: its declaration, its categories and how its entries list.
│  │  ├─ debt  The debt record: the `@debt` marker a comment opens with, the statement it states, and the listing of a project's markers from the comments its host reads.
│  │  ├─ kinds  Every record kind together: the kind an entry ID or a kind name names, how each kind's entries print on one line and the namespace check across kinds.
│  │  ├─ logs{lookup}  The friction, discarded, pending, missing and instruction-lapse record kinds, each one YAML file, over the cheap kind lookup.
│  │  │  └─ lookup  Find a log kind by name from its declaration alone, so command declarations read the kinds without loading the record core.
│  │  └─ store{ids matching time}  The record core: the kind contract, its YAML store, entry IDs, creation times, taps, schema and word-cap checks, ranked search and the generated index.
│  │     ├─ ids  Recognise and read the IDs of record entries.
│  │     ├─ matching  Match and rank text against queries: the query tree, swappable matchers and field-weighted ranking.
│  │     └─ time  Read points in time from durations back from a reference time and from ISO 8601 dates and date-times.
│  └─ scratch  The scratch copies agents make: the record proving which session created each, what one holds that exists nowhere else, and the removal refusing any it cannot prove.
└─ workflows/  #workflows/…  config < lint < commands < hosting  What joins the core, the harnesses and the tools for a project, and offers them to it, to metalbrain's commands and to the tools hosting metalbrain.
   ├─ commands{contributions*}  The host answering metalbrain's commands and hooks, from the source a config states a project through.
   │  └─ contributions*  The check a package runs in its own tests on the instructions it contributes.
   ├─ config*  Metalbrain's own config file: its definer, its options with their defaults, and its loading, none read from the project's other files.
   ├─ hosting*  The versioned functions a tool runs metalbrain through on a project it hosts, declaring all it calls on what that tool hands in.
   └─ lint*  Metalbrain's ESLint plugin: the rules holding files to the formats metalbrain defines, the packs grouping them and their types.
```
