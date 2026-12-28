---
"@auaust/metalbrain": minor
---

- Add the option `localFiles`, the files a project keeps local to a checkout, in place of metalbrain's own
- Add the option `foreignDirectives`, the directives and line markers other tools own in instruction files, which sync leaves as they are
- Add the option `claudePermissions`, whose `deny` lists permission rules added to those Claude Code's settings deny
- Remove! `listLocalFiles` from the `host` option
  Migrate: State the whole list as `localFiles`, or a function computing it. It no longer receives metalbrain's own files, which the list replaces: a tool adds those `listFiles` of `@auaust/metalbrain/hosting/v1` marks `local`.
- Remove! `listDirectives` from the `host` option
  Migrate: State the names as `foreignDirectives`, or a function computing them.
- Remove! `listDeniedPermissions` from the `host` option
  Migrate: State the rules as `claudePermissions: { deny }`, or a function computing that object.
