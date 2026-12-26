---
"@auaust/metalbrain": minor
---

- Add the `depop` skill, which works through a project's backlog for hours: it sorts the entries, has groups of them fixed and reviewed, and reports what changed and what waits on the user
- Change the instructions to have agents state on a backlog entry what it waits on, name the changes deserving a second look, commit work briefed without an issue, and hand work of another repository over as a resume prompt
- Change! the `merger` agent to `reviewer` and its `merging` skill to `reviewing`, which seek defects, then cleanup, then simplification, and no longer need GitHub planning; `agents stats` keeps past runs under `merger`
  Migrate:
  1. In `.config/metalbrain/word-caps.json`, rename `agent:merger` to `agent:reviewer`, `skill:merging` to `skill:reviewing`.
  2. Rename `merger`, `skills/merging` in your own instructions and `readers`.
  3. Rename held `merger/review-*` branches to `reviewer/review-*`.
  4. Sync.
