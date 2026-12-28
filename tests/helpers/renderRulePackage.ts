/**
 * The files of the package `name` installed in a project, stating its rule
 * generators in a module whose default export is the source `rules`.
 */
export function renderRulePackage(
  name: string,
  rules: string,
): Record<string, string> {
  const directory = `node_modules/${name}`;

  return {
    [`${directory}/package.json`]: JSON.stringify({
      name,
      type: "module",
      exports: { "./agents/rules": "./rules.js" },
    }),
    [`${directory}/rules.js`]: `export default ${rules};`,
  };
}
