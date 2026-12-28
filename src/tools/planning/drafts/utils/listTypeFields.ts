import type {
  ManifestField,
  ManifestTarget,
} from "#tools/planning/drafts/types";

export function listTypeFields(
  { types }: ManifestTarget,
  type: unknown,
): readonly ManifestField[] {
  return types.find(({ name }) => name === type)?.fields ?? [];
}
