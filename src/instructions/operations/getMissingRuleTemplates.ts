import { values } from "@auaust/toolkit/object";

import { attributionRules } from "#instructions/constants";
import { getRuleReferences } from "#instructions/operations/getRuleReferences.ts";
import { getRuleTemplates } from "#instructions/operations/getRuleTemplates.ts";
import type { FragmentRenderer } from "#instructions/ports";
import type { InstructionRegistry } from "#instructions/types";
import type { Filesystem } from "#project/files";

export async function getMissingRuleTemplates({
  filesystem,
  instructions,
  renderer,
}: {
  filesystem: Filesystem;
  instructions: InstructionRegistry;
  renderer: FragmentRenderer;
}) {
  const [references, templates] = await Promise.all([
    getRuleReferences({ filesystem }),
    getRuleTemplates({ instructions, renderer }),
  ]);

  const owned = new Set<string>(values(attributionRules));

  const missing = await Promise.all(
    templates.map(async ({ name, file, reference }) => {
      return (
        !owned.has(name) &&
        !references.has(reference) &&
        !(await filesystem.exists(file))
      );
    }),
  );

  return templates.filter((_, index) => missing[index]);
}
