import type { RecordKind } from "#tools/records/store/types";

const namespacePattern = /^[A-Z]+$/u;

/**
 * Each departure of `kinds` from the namespace contract: a namespace of other
 * characters than uppercase letters, and one an earlier kind already declares.
 */
export function findNamespaceViolations(
  kinds: readonly (Pick<RecordKind, "name" | "namespace"> & {
    /**
     * The package declaring it, if any, which its violations name.
     */
    readonly contributor?: string | undefined;
  })[],
): string[] {
  const violations: string[] = [];

  const owners = new Map<string, string>();

  for (const { name, namespace, contributor } of kinds) {
    const origin = contributor === undefined
      ? ""
      : `, declared by ${contributor}`;

    if (!namespacePattern.test(namespace)) {
      violations.push(
        `The ${name} kind's namespace "${namespace}" holds other characters than uppercase letters${origin}`,
      );
    }

    const owner = owners.get(namespace);

    if (owner === undefined) {
      owners.set(namespace, name);
    } else {
      violations.push(
        `The ${name} kind's namespace ${namespace} is already the ${owner} kind's${origin}`,
      );
    }
  }

  return violations;
}
