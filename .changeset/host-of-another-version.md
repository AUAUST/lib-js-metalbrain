---
"@auaust/metalbrain": patch
---

- Change a host function metalbrain does not know from an error to a warning of `sync` and `agents check`, naming metalbrain to update, a misspelling to check, or the host to update where metalbrain dropped the function
- Add `package` to the `host` option and `false` as the answer of each of its functions: once the host names its package, `sync` and `agents check` warn of the functions it neither gives nor sets to `false`, naming that package to update
- Fix a configuration or host that cannot be used turning off the shell traps needing neither, and the record of the files an agent's shell calls change
- Change the message of a hook that could not run all its checks to tell how to repair it
- Fix a run recorded without its issue or thoroughness giving no reason
