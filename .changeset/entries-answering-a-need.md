---
"@auaust/metalbrain": minor
---

- Remove! the root entry and the entries `backlog`, `claude`, `commands`, `debt`, `facts`, `files`, `hooks`, `kinds`, `planning`, `records`, `runtimes` and `workspace`
  - Migrate: In a tool, open `@auaust/metalbrain/hosting/v1` with `createSurfaceOpener` of `@auaust/nexus/surfaces`: `openProject` replaces `loadHostedSource`, `installSetup` the setup functions, `fillReference` the reference filler, and `findRelatedRecords` the record search. Run what only a command does through the `metalbrain` program.
- Remove! every `constants` entry
  - Migrate: Call, from `@auaust/metalbrain/hosting/v1`, `listFiles` for the paths of metalbrain's files, `listGeneratedRules` for those of generated rules, `listAgents` for `ownAgents` and `getContributionSlots` for `instructionSlot`.
- Remove! with these entries the types of what the `host` option's functions take and answer, such as `HookGuards`, `CommentLister`, `BinaryTrap` and `LinkedCheckout`
  - Migrate: Take each from `HostFunctions` of `@auaust/metalbrain/config`, as `HostFunctions["listComments"]`.
- Remove! from `@auaust/metalbrain/instructions` all but `defineInstruction`, `defineDocument`, their types, and the types of what a package contributes: `InstructionContribution`, `InstructionEntry` and the entry of each kind, `AgentRuleGenerator`, `GeneratedRule` and `DirectoryDescription`
  - Migrate: A package contributing instructions keeps its imports. A tool takes the rest from `@auaust/metalbrain/hosting/v1`, as above.
- Remove! `loadConfig` from `@auaust/metalbrain/config`, with the types `MetalbrainConfig` and `MetalbrainOptions`
  - Migrate: Open the project with `openProject` of `@auaust/metalbrain/hosting/v1`.
