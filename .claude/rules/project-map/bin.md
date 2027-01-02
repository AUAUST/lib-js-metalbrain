---
paths:
  - bin/**
---

# Project map: bin

```
bin/  The `metalbrain` CLI: a Node program published with the package and run in the user's project, each command thin over `src` domains.  (global roles: tsconfig.json tsconfig.*.json executable.ts *.ts)
└─ metalbrain{agents{rules skills} backlog github{labels} guide hook{claude} logs planning{issue{part} walk} scratch}  Metalbrain agent commands: agent integration, dispatch and runs, issue planning, GitHub metadata, the shared backlog, the agent logs, ranked search across record kinds, debt markers, scratch copies, and the hooks the runtimes run directly from their settings.
   ├─ agents{rules skills}  Agent lifecycle and instruction commands.
   │  ├─ rules  Install shared agent rules.
   │  └─ skills  Install shared agent skills.
   ├─ backlog  Create, find, update, tap, merge, move and close the categories and entries of one log of work, the backlog or a declared one, and relocate their sites; registered once per log.
   ├─ github{labels}  Snapshot GitHub metadata and sync the current repository's labels.
   │  └─ labels  Sync the current repository's labels with the config.
   ├─ guide  List the guides reaching a project and print one.
   ├─ hook{claude}  Agent runtime hook commands of metalbrain.
   │  └─ claude  Claude hook events of metalbrain.
   ├─ logs  Add, find, update, tap, merge, close and count the entries of one log record kind; registered once per kind, under the kind's name.
   ├─ planning{issue{part} walk}  Draft, publish and walk planned GitHub issues.
   │  ├─ issue{part}  Read, comment on and close published issues, create, claim, change, check and publish issue drafts, and check published issues.
   │  │  └─ part  Add, replace, remove, disprove and move the numbered parts of issue drafts.
   │  └─ walk  Check a walked issue tree.
   └─ scratch  Create, list and remove the scratch copies agents make.
```

Commands: one directory per command group, whose `index.ts` declares it; the root group's `executable.ts` runs it and `actions/` holds one action module per command; any other module holds a command, several or a group, which a group's `index.ts` declares or loads.
