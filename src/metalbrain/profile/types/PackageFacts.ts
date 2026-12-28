import type { FactDeclaration } from "#metalbrain/profile/types/FactDeclaration.ts";
import type { FactValue } from "#metalbrain/profile/types/FactValue.ts";

/**
 * The facts packages declare, by package, then by each name a fact has or had,
 * each with what the project states of it, or its default.
 */
export type PackageFacts = ReadonlyMap<
  string,
  ReadonlyMap<string, FactDeclaration & { readonly value?: FactValue }>
>;
