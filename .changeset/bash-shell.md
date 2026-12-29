---
"@auaust/metalbrain": patch
---

- Change `metalbrain sync` to make Claude Code run agents' shell commands in Bash, setting `CLAUDE_CODE_SHELL` to `bash` under `env` in `.claude/settings.json` unless the project sets it: the first `bash` on `PATH` runs them, 3.2 on a macOS without another, and the aliases and functions of `.zshrc` no longer load. A session already open keeps its shell until restarted
- Add `claudeBash`, on by default, whose `false` makes sync leave the `env` settings as found
- Change the shell guard to let words starting with `=` through where Claude Code runs commands in Bash
- Fix the guards missing a command held in a variable or loop word that Bash splits, as in `c="kill -9 -1"; $c`, and `kill` signals left unquoted, as in `kill -$signal`: write `kill -"$signal"`
