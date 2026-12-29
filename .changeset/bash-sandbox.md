---
"@auaust/metalbrain": patch
---

- Change `metalbrain sync` to turn on Claude Code's Bash sandbox in `.claude/settings.json`: agents' shell commands write only in the project and temporary folders, and signal no process outside; what the project sets under `sandbox` stays. To turn it off, set `sandbox.enabled` to `false` there. On each machine whose pnpm differs from the one a project pins, run `pnpm config set --global store-dir <store>` once, `<store>` being what `pnpm store path` prints outside the sandbox, without its trailing `/v<n>`: pnpm otherwise loses its store inside the sandbox, and each `pnpm` command fails after about 70 seconds
- Change the commands sync excludes from that sandbox, `git commit`, `gh` and the `metalbrain` ones reaching GitHub, Claude or its settings, to need a Bash call of their own: chained or piped, they stay inside, where `git add … && git commit …` fails to sign
- Add `claudeSandbox`, on by default, whose `false` makes sync leave the `sandbox` settings as found
