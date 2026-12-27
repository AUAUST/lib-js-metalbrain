---
"@auaust/metalbrain": minor
---

- Change! `loadConfig` to take the start directory alone, the config it gives stating its options' warnings in `findings()`
  Migrate: Drop the second argument of `loadConfig`, and print what `findings()` gives once the options are loaded where its reporter printed them.
- Change! `declareAgentOptions`, `declareClaudeOptions` and `declarePlanningOptions` to give declarations of `@auaust/nexus/options`
  Migrate: Compose them with `declareObject` of `@auaust/nexus/options`, and read them with its `readOptions`.
- Change! `ProjectSource` of `@auaust/metalbrain/commands` to need `loadFindings`, which `sync` and `agents check` print
  Migrate: Give each source you write yourself a `loadFindings` resolving to `{ key, severity, message }` entries, or to an empty list.
- Change! options taking an object, such as `wordCaps`, `github` or `github.repositories`, to refuse an empty array or a class instance instead of accepting it
  Migrate: Write each as a plain object, or leave it out when it states nothing.
- Change the errors on options to list each mistake as the config file, the option's whole path and the reason
- Change the error on a config written for 0.1.0 to ask, for each repository, for its visibility and to name where to state it
- Change the warnings on options, such as a list stating an item twice, to print once in `sync` and `agents check` alone, instead of in every command and hook
