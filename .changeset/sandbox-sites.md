---
"@auaust/metalbrain": patch
---

- Add the `agents.sites` slot: a listed package states under `sites`, in its `./agents` export, the sites commands in Claude Code's Bash sandbox may reach, typed by `SiteContribution`, each entry with its `package` and a `name` unique within it, and a host tool opens it from `getContributionSlots`
- Change `metalbrain sync` to add those sites, with `github.com` and `api.github.com`, to `sandbox.network.allowedDomains` in `.claude/settings.json`, removing none
- Add `claudeSites`, whose `hosts` states the project's own sites and whose `contributed: false` declines the contributed ones: sandboxed commands can send what they read to each allowed site
