/**
 * `names`, or every one of `known` without them.
 *
 * @throws {Error} One of `names` is not `known`.
 */
export function requireKnownNames<Name extends string>(
  kind: string,
  known: readonly Name[],
  names: readonly string[] = known,
): readonly Name[] {
  return names.map((name) => {
    const found = known.find((candidate) => candidate === name);

    if (found === undefined) {
      throw new Error(
        `The installed @auaust/metalbrain has no ${kind} "${name}", only ${known.join(", ")}: update it, or check the name`,
      );
    }

    return found;
  });
}
