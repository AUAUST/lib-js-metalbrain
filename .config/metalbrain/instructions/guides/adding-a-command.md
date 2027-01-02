- **Who reads it.** Mostly agents, from `--help` and never from the code. A description says what the command prints, what it refuses and what an option changes; `helpNotes({ consider })` says when to think of it, which a description leaves out.
- **Where it goes.** Extend the group owning the concern before opening one, and reword the group's own description when it no longer covers what the group does.
- **Why actions load late.** Every command declares itself on each run, `--help` and the hooks' commands included, so what a declaration imports slows them all. Inside an action, static imports cost only that command.
- **What a command needs of a project.** It goes through a method of `CommandProject`, added in `createCommandProject` with its own dynamic import, so the other commands do not load it.
- **A new group.** List it in `bin/metalbrain/builtins.ts`; nothing finds it by its directory.
- **Tests.** `runDefinition(bindMetalbrain(), '<group>', …)` runs a command in process, far faster than spawning the binary, which only what the process itself does needs.

`bin/metalbrain/scratch` shows a group, `agents hooks` in `bin/metalbrain/agents/index.ts` a subcommand.
