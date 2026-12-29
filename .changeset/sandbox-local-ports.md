---
"@auaust/metalbrain": patch
---

- Add `claudeLocalPorts`, off by default, whose `true` makes `metalbrain sync` let agents' commands open local ports in Claude Code's Bash sandbox: set it where tests start a server and fail there with `listen EPERM`. On macOS, the only system it affects, it also lets those commands reach every service on `localhost`
