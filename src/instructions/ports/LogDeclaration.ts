interface LogDeclarationBase {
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

/**
 * A log as a project's config or a listed package, in its `agents.logs` slot,
 * declares it: its kind fixes its entries' fields and commands, its name its
 * file, or its directory for a log of work.
 */
export type LogDeclaration =
  | (LogDeclarationBase & { readonly kind: "observation" })
  | (LogDeclarationBase & {
      readonly kind: "work";
      /**
       * Whether entries merge only within their category.
       */
      readonly groupsApart?: boolean | undefined;
    });
