---
"@auaust/metalbrain": patch
---

- Change hooks to answer faster: a shell command no check applies to, and an output within the limit, load neither the project's config nor its host; run `metalbrain sync` for the hook commands to hold the output limit and when each check applies, and again after changing either, as `agents check` reports
- Add the `listLintedEndings` host function, stating the endings of the files `lintEdit` reports on, so editing any other loads neither the config nor the host once `metalbrain sync` has written them
- Change the message of a hook check that fails to name the check and its owner
- Fix a subagent's shell command running `git status` twice after a failed one
- Fix a notice on a subagent's shell command lost when recording what the command changes fails
