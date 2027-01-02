/**
 * A log as a project declares it: its kind fixes its entries' fields,
 * its name its file.
 */
export interface LogDeclaration {
  readonly kind: "observation";
  /**
   * The log's command group, as in `pnpm metalbrain <name> …`.
   */
  readonly name: string;
  /**
   * The uppercase letters opening each entry ID.
   */
  readonly prefix: string;
  /**
   * What its entries are for, as help states it.
   */
  readonly purpose: string;
  /**
   * The events closing an entry, each name with its meaning.
   */
  readonly closing?: Readonly<Record<string, string>> | undefined;
}
