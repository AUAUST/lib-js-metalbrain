/**
 * Each of `names`, options of `entries`, with the former names it is
 * still read under.
 */
export function listOptionNames(
  entries: Readonly<
    Record<string, { readonly formerNames?: readonly string[] | undefined }>
  >,
  names: readonly string[],
): readonly string[] {
  return names.flatMap((name) => {
    return [name, ...(entries[name]?.formerNames ?? [])];
  });
}
