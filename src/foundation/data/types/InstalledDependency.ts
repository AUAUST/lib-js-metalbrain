import type { PackageName } from "#types";

/**
 * A package a project has installed, through others or not.
 */
export interface InstalledDependency {
  /**
   * The name it is imported by.
   */
  readonly name: PackageName;
  /**
   * Its `package.json`, unchecked.
   */
  readonly manifest: unknown;
  /**
   * Whether the project's own manifest names it.
   */
  readonly isDirect: boolean;
  /**
   * Whether every machine installs it: not when optional dependencies
   * alone lead to it.
   */
  readonly isRequired: boolean;
}
