---
"@auaust/metalbrain": minor
---

- Add struck notes to issues: a fact, lead, assumption or decision removed from a published issue leaves `~~Moved to <part>~~`, `~~Merged into <part>~~` or, among facts and decisions, `~~Dropped because <why>~~` under its number, and a disproven lead or assumption stays as `~~<text>~~ <finding>`, each of 15 words at most and none counted in its section's limits
- Add `--notes` to `planning issue read`, which otherwise prints of those notes only their numbers
- Change! `planning issue publish` to refuse a draft that lost a numbered entry GitHub holds without its note, and the checks of drafts to refuse a struck entry of another form and a question or planning point cited by number
  Migrate: In each local draft, put the removed entry's note back under its number, and name the decision awaited by its subject.
