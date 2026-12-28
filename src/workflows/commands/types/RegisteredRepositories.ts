/**
 * The `github.repositories` option: each repository with its visibility, by short
 * name, `false` dropping one.
 */
export type RegisteredRepositories = Readonly<
  Record<
    string,
    | false
    | {
        readonly repository: string;
        readonly visibility: "private" | "public";
      }
  >
>;
