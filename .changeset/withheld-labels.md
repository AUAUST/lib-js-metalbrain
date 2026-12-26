---
"@auaust/metalbrain": patch
---

- Secure `github fetch`: unless the current repository is stated private, the snapshot and planning sheet no longer hold the labels of registered repositories not stated public; `planning issue publish` checks those against GitHub before writing
  Migrate:
  1. In a repository not stated private that registers ones not stated public, run `metalbrain github fetch`.
  2. Sync.
