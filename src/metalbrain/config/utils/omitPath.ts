import { isArray, isObject } from "@auaust/toolkit";
import { entries, fromEntries } from "@auaust/toolkit/object";

/**
 * A copy of `value` without what it holds at `path`.
 */
export function omitPath(
  value: unknown,
  [name, ...rest]: readonly string[],
): unknown {
  if (name === undefined || !isObject(value)) {
    return value;
  }

  if (isArray(value)) {
    return value.map((item: unknown, index) => {
      return String(index) === name ? omitPath(item, rest) : item;
    });
  }

  return fromEntries(
    entries(value)
      .filter(([key]) => {
        return key !== name || rest.length > 0;
      })
      .map(([key, member]) => {
        return [key, key === name ? omitPath(member, rest) : member] as const;
      }),
  );
}
