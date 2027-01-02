import { isString } from "@auaust/toolkit";

/**
 * What a package contributes stating each of `entries` as a definition, whose
 * text is at its `body` or else at the path of its kind and name.
 */
export function defineEntries(
  entries: readonly {
    readonly kind: string;
    readonly name: string;
    readonly title?: string;
    readonly description?: string;
    readonly body?: string | { readonly text: string; readonly slots?: object };
    readonly [field: string]: unknown;
  }[],
) {
  return {
    version: "2.0",
    entries: entries.map(
      ({
        kind,
        name,
        title = name,
        description = `The ${name}.`,
        body = `${kind}s/${name}`,
        ...entry
      }) => {
        return {
          kind,
          name,
          category: "fixture",
          ...(kind !== "agent" && { title }),
          description,
          ...entry,
          body: isString(body) ? { text: body } : body,
        };
      },
    ),
  };
}
