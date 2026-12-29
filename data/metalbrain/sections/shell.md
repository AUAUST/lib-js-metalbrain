---
title: Shell
description: Write commands that work, and are accepted, the first time.
---

## Shell

Write every command so:

- **Portable.** POSIX sh, with only options macOS's BSD tools have.
- **Quoted.** Single-quote every literal argument, double-quote every expansion. Write a list out in its loop or pipe it to `xargs`. Pass text to an interpreter (`sed`, `perl`, `awk`) as an argument or file, never inside its program. Give `metalbrain` literals only.
- **Known.** Run a form your instructions or an earlier output give without asking help. Never guess another: read `--help` whole at the narrowest command path you know, filtering only a root's help.
- **Bounded.** Select the files, lines or fields you need; send a long log, errors included, to a file and read excerpts.
- **In place.** Never `cd`, which moves later and parallel calls: use the tool's directory option or `(cd '<directory>' && <command>)`.
- **Separable.** One refused part cancels its whole call, earlier steps included: chain only steps useless without each other. Run alone in its call, unpiped, each command that deletes, commits, syncs, dispatches an agent or reaches GitHub, `planning issue` included.
- **Contained.** Delete only what you created this session or a commit holds, by literal absolute paths without variable, glob or brace. Signal only processes you started; bound a run by the Bash tool's timeout. Run nothing for the load it creates: show a failure depending on timing by a test controlling what is late or interrupted.

**Claude Code auto mode.** Unless the user's message names the action, its classifier denies losing uncommitted work, running downloaded code, installing a package the lockfile lacks, publishing, loosening a check and reading secrets. Read code instead of running it, move a replaced file to its successor's path instead of deleting it; otherwise ask the user to name the action, or, as a subagent, report it.
