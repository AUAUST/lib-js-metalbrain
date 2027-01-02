---
"@auaust/metalbrain": patch
---

- Add the `logs` config option, declaring logs of work, with the backlog's commands, or of observations beside metalbrain's own
- Add the `agents.logs` slot, where a package declares logs for the projects listing it
- Add a line on each declared log to the agent records rule, and the `declared-logs` fact holding those lines
- Add declared logs' files to those a stopping run may change unchecked, and to `listFiles` of `hosting/v1` when given a project
