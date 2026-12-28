import { ruleFrontmatterKeys, rulesDirectory } from "#instructions/constants";
import { getRegisteredTemplates } from "#instructions/operations/getRegisteredTemplates.ts";
import { createInstructionFile } from "#instructions/utils/createInstructionFile.ts";
import type { FragmentRenderer } from "#instructions/ports";
import type { InstructionRegistry } from "#instructions/types";

export async function getRuleTemplates(config: {
  renderer: FragmentRenderer;
  instructions: InstructionRegistry;
}) {
  const templates = await getRegisteredTemplates("rule", config);

  return templates.map((template) => {
    const { name, paths, reference, body } = template;

    const frontmatter = {
      keys: ruleFrontmatterKeys,
      values: paths === undefined ? {} : { paths },
    };

    return {
      ...template,
      file: `${rulesDirectory}/${name}.md`,
      frontmatter,
      content: createInstructionFile({
        frontmatter: paths === undefined ? undefined : frontmatter.values,
        reference,
        body,
      }),
    };
  });
}
