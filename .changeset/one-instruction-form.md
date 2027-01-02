---
"@auaust/metalbrain": minor
---

- Change! the slot `agents.instructions` to read only definitions: a package stating a bare list, or the version `1.0`, is left out of the sync, a warning naming it and what to update
  Migrate: State `{ version: "2.0", entries }`, each entry written with `defineInstruction`, its `title`, `description` and `body` in code. Turn each block marker of its Markdown texts into a `{{name}}` slot, and delete their frontmatter.
- Remove! the types `AgentEntry`, `InstructionEntry`, `RuleEntry`, `SectionEntry` and `SkillEntry` from `@auaust/metalbrain/instructions`
  Migrate: Use `InstructionDefinition`, or `Extract<InstructionDefinition, { kind: "rule" }>` for one kind. In a project on `@auaust/engrenage` 0.37.0 to 0.39.1 type-checking library declarations (`skipLibCheck: false`), upgrade it to 0.40.0: theirs import `InstructionEntry`.
