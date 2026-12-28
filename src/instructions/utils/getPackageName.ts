/**
 * The name of the package holding an extension, which a listed one is named after.
 */
export function getPackageName({
  name,
  package: declarer,
}: {
  readonly name: string;
  readonly package?: { readonly name: string } | undefined;
}): string {
  return declarer?.name ?? name;
}
