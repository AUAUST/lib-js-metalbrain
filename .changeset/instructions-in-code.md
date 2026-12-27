---
"@auaust/metalbrain": patch
---

- Add `@auaust/metalbrain/instructions/form`, which defines sections, rules, skills and agents as plain data over Markdown texts holding `{{name}}` slots and regions, renders them, lists what they read and checks a definition against its texts; sync does not install them yet
- Add `metalbrainFacts` to `@auaust/metalbrain/facts/constants`, the facts such a definition may name, and `compassOption` and `syncCommand` to the facts metalbrain renders from
