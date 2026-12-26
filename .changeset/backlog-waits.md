---
"@auaust/metalbrain": patch
---

- Add `backlog wait` and `backlog unwait`, stating what an entry waits on, another entry included, and the reason or, on the user, the questions to answer
- Add `--takeable`, `--waits-on` and `--due` to `backlog list`, which shows what each entry waits on
- Add `backlog questions`, listing the questions entries wait for the user to answer
- Add `backlog relate`, `backlog unrelate` and `--related` on `backlog add`, naming entries to consider together, which `backlog close` lists
