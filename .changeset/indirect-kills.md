---
"@auaust/metalbrain": patch
---

- Change the shell guard to refuse a `kill` whose targets come from `xargs`, or from a variable the command does not assign from `$!`
