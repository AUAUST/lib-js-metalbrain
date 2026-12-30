---
"@auaust/metalbrain": patch
---

- Fix commits failing to sign after their whole gate ran in Claude Code's Bash sandbox: the shell guard refuses beforehand each `git commit` the sandbox would keep from the signing key, as one piped, chained, redirected to a file or run through `git -C`, and tells what to change
