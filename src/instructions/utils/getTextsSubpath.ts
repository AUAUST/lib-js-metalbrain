import {
  metalbrain,
  metalbrainPackage,
  projectOwner,
} from "#instructions/constants";

/**
 * The subpath under which references name the instruction texts of the package
 * `name`: its root for metalbrain's package and the project, which export none,
 * and for any other its metalbrain directory, which exports them.
 */
export function getTextsSubpath(name: string): "." | `./${typeof metalbrain}` {
  return name === metalbrainPackage || name === projectOwner
    ? "."
    : `./${metalbrain}`;
}
