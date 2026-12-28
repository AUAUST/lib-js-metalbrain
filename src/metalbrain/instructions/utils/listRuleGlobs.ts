import { rulesDirectory } from "#metalbrain/instructions/constants";
import type { Globs } from "#types";

/**
 * The rule files the generator called `name` owns, from the project's root.
 */
export function listRuleGlobs(name: string): Globs {
  return [`${rulesDirectory}/${name}.md`, `${rulesDirectory}/${name}/**/*.md`];
}
