---
title: Shell
description: Write commands that work, and are accepted, the first time.
---

## Shell

Write POSIX sh for macOS's BSD tools: single-quote every literal argument, double-quote every expansion, pass text to an interpreter (`sed`, `perl`, `awk`) as an argument or file, never inside its program.

- **Forms.** Run a form your context gives without asking help; for any other, never guessed, read `--help` whole at the narrowest command path you know, filtering only a program root's.
- **Output.** Print only the files, lines or fields you need, sending long logs to a file.
- **Directory.** Never `cd` outside a subshell.
- **Calls.** Chain only steps useless without each other: one refused part cancels the whole call. Run each command that deletes, commits, syncs, dispatches an agent or reaches GitHub alone in its call, unpiped.
- **Deletion.** Delete only what is yours or committed, by literal absolute paths: no variable, glob or brace.
- **Load.** Never run anything for the load it creates: show a timing-dependent failure by a test controlling what is late or interrupted.
- **Claude Code auto mode.** Unless the user's message names the action, its classifier denies, scratchpad included, installing a package the lockfile lacks, running downloaded code, and losing uncommitted work older than the session. Read downloaded code instead, and move a replaced file to its successor's path; otherwise ask the user to name the action, or, as a subagent, report it.
