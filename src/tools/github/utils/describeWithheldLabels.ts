/**
 * Why the snapshot holds no labels of `repository`, and how to list them.
 */
export function describeWithheldLabels(repository: string): string {
  return `withheld from the committed snapshot, as ${repository} is not stated public, nor the current repository private: list them with \`gh label list --repo ${repository} --limit 1000\``;
}
