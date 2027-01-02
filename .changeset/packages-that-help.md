---
"@auaust/metalbrain": patch
---

- Add installed packages stating when they help to `metalbrain guide`, those installed only through others included
- Add the `metalbrain` key of a package's `package.json`, as `{ "version": "1.0", "helps": "<when it helps>" }`, telling every project it is installed in when it helps
- Add `findHelpViolations` to `@auaust/metalbrain/instructions/check`, with which a package's tests check that statement
- Change the line of `AGENTS.md` on `metalbrain guide` to cover these packages, and install it where one exists without a guide
