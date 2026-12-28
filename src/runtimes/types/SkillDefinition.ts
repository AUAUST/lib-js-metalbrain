import type { getSkillDefinitions } from "#runtimes/operations/getSkillDefinitions.ts";

export type SkillDefinition = Awaited<
  ReturnType<typeof getSkillDefinitions>
>[number];
