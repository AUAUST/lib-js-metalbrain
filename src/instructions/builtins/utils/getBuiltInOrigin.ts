import { builtInDefinitionsFolder } from "#instructions/constants";

/**
 * Where the texts of the built-in instructions and documents sit in metalbrain,
 * installed at `root`.
 */
export function getBuiltInOrigin(root: URL): URL {
  return new URL(`${builtInDefinitionsFolder}/`, root);
}
