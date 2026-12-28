/**
 * GitHub's GraphQL answer to a lookup of referenced issues, an error standing
 * for each `exists` refuses; `undefined` when `query` looks none up.
 */
export function answerReferences(
  {
    query,
    variables,
  }: {
    readonly query: string;
    readonly variables?: Readonly<Record<string, unknown>>;
  },
  exists: (repository: string, number: number) => boolean,
) {
  const lookups = [
    ...query.matchAll(
      /(r\d+): repository\([^)]*\) \{((?: i\d+: issueOrPullRequest\([^)]*\) \{ __typename \})+) \}/gu,
    ),
  ];

  if (lookups.length === 0) {
    return;
  }

  const errors: object[] = [];

  const data = Object.fromEntries(
    lookups.map(([, alias = "", selection = ""]) => {
      const repository = `${variables?.[`${alias}Owner`]}/${variables?.[`${alias}Name`]}`;

      const found = [...selection.matchAll(/number: (\d+)/gu)].map(
        ([, number]) => {
          const field = `i${number}`;

          if (exists(repository, Number(number))) {
            return [field, { __typename: "Issue" }];
          }

          errors.push({
            type: "NOT_FOUND",
            path: [alias, field],
            message: `Could not resolve to an issue or pull request with the number of ${number}.`,
          });

          return [field, null];
        },
      );

      return [alias, Object.fromEntries(found)];
    }),
  );

  return errors.length === 0 ? { data } : { data, errors };
}
