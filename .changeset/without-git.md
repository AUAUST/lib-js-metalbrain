---
"@auaust/metalbrain": patch
---

- Change the search for metalbrain's config outside a Git checkout to take the nearest one above, however far up, no longer the starting directory's alone
- Fix the check before a run stops, which outside a Git checkout checked nothing: it covers the project's files the run edited, and says that those its shell commands changed are left out
