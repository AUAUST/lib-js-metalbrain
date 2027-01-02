---
"@auaust/metalbrain": patch
---

- Add the `logs` config option, declaring logs of work, with the backlog's commands, or of observations beside metalbrain's own
- Add to a declaration `closing`, the events one of which `close --event` must name to close an entry, and for a log of work `groupsApart`, which refuses merging entries of different categories
- Add the `agents.logs` slot, where a package declares logs for the projects listing it
- Add a line on each declared log to the agent records rule, and the `declared-logs` fact holding those lines
- Add declared logs' files to those a stopping run may change unchecked, and to `listFiles` of `hosting/v1` when given a project
