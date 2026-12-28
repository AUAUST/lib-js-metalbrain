---
"@auaust/metalbrain": patch
---

- Add `metalbrain agents hooks [session]`, showing where the time of each Claude Code hook call went: starting Node, metalbrain, the project's config, its host, and each command or request waited for, and the time, owner and outcome of each check it ran; `--all` lists the slowest calls and checks of every session, with the calls' causes
- Add a notice to the user when a hook holds an agent past one second, the checks of its host and the commands they start left out, naming what took the time, once a session for each hook and cause; a subagent's is told at the main session's next hook
