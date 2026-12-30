---
"@auaust/metalbrain": patch
---

- Change `metalbrain sync` to add `~/Library/pnpm/store` and `/private/tmp/pnpm-store-operation-locks-501` to `sandbox.filesystem.allowWrite` in `.claude/settings.json` where the project has a `pnpm-lock.yaml`, removing none, so that sandboxed installs can write pnpm's package store on macOS; an account whose user ID is not 501 adds its own lock directory
- Add `claudePackageStore`, on by default, whose `false` declines those entries: a sandboxed command can alter the packages other projects install from that store
