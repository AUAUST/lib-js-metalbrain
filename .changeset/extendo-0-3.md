---
"@auaust/metalbrain": patch
---

- Change `metalbrain --help` to print the whole contract of the program and its direct subcommands only, deeper commands in overview: ask help at a group for its options, or `--output json` for every contract
- Change help below the program's root to print the contract asked for first, naming the run options after it
- Fix help stating an option conflict only on one of its two options
- Fix help of one `backlog` command loading every backlog command: it answers sooner
