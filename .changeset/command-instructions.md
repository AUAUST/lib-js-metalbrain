---
"@auaust/metalbrain": patch
---

- Change how the shared instructions have agents run commands: written for any shell and macOS's own tools, taken from their context or from help read whole, bounded in output, without `cd`, and each deletion, commit, sync, dispatch or GitHub command alone in its call. Every role grows by 222 words
- Change the shared instructions to have agents run nothing for the load it creates, show a failure depending on timing by a test controlling it, and raise a time limit only for the test or hook measured to need it
- Change the shared instructions to state the fields each record command takes, and to fill scratch copies with `metalbrain scratch create --from`
