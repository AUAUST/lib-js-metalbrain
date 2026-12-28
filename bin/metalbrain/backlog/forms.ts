import { CommandUsageError } from "@auaust/extendo";

/**
 * The value given as an argument or as the option `name`, in either form.
 *
 * @throws {CommandUsageError} When both are given and differ.
 */
export function pickForm(
  name: string,
  positional: string | undefined,
  flagged: string | undefined,
) {
  if (
    positional !== undefined &&
    flagged !== undefined &&
    positional !== flagged
  ) {
    throw new CommandUsageError(
      `The ${name} is given both as an argument, \`${positional}\`, and as --${name}, \`${flagged}\`: give it once`,
    );
  }

  return positional ?? flagged;
}

/**
 * The value `pickForm` picks, required.
 *
 * @throws {CommandUsageError} When neither form is given, or both and they differ.
 */
export function requireForm(
  name: string,
  positional: string | undefined,
  flagged: string | undefined,
) {
  const value = pickForm(name, positional, flagged);

  if (value === undefined) {
    throw new CommandUsageError(
      `missing the ${name}: give it as an argument or as --${name}`,
    );
  }

  return value;
}
