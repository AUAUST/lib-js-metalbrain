---
"@auaust/metalbrain": patch
---

- Change issue checks, dispatches, claims, releases and publishes to read each issue in one GitHub request, plus one for each of its lists holding items, and every issue it references in one more, so checks no longer exhaust the hourly quota sessions share
- Fix failures on GitHub's limits naming neither the limit nor its end: they state whether the hourly quota or the secondary limit refused the request and when it lifts, and no longer suggest a direct `gh` command or a missing permission
