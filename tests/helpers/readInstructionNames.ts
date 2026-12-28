import {
  createSourceFile,
  forEachChild,
  isIdentifier,
  isObjectLiteralExpression,
  isPropertyAssignment,
  isStringLiteral,
  ScriptTarget,
  type Node,
  type ObjectLiteralExpression,
} from "typescript";

const kinds = new Set(["section", "rule", "skill", "agent", "document"]);

function readProperty(
  { properties }: ObjectLiteralExpression,
  key: string,
): string | undefined {
  for (const property of properties) {
    if (
      isPropertyAssignment(property) &&
      isIdentifier(property.name) &&
      property.name.text === key &&
      isStringLiteral(property.initializer)
    ) {
      return property.initializer.text;
    }
  }
}

/**
 * The instructions the TypeScript `source` states as object literals, each
 * as `<kind>:<name>`.
 */
export function readInstructionNames(source: string): ReadonlySet<string> {
  const names = new Set<string>();

  function visit(node: Node): void {
    if (isObjectLiteralExpression(node)) {
      const kind = readProperty(node, "kind");
      const name = readProperty(node, "name");

      if (kind !== undefined && name !== undefined && kinds.has(kind)) {
        names.add(`${kind}:${name}`);
      }
    }

    forEachChild(node, visit);
  }

  visit(createSourceFile("source.ts", source, ScriptTarget.Latest));

  return names;
}
