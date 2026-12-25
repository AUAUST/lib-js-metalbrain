---
"@auaust/metalbrain": patch
---

- Fix Claude Code's shell guard letting a `git`, `npx`, `sed` or other guarded command run unchecked when it cannot parse it: it refuses the command, asking for POSIX sh
