import { getInstructionTemplates } from "#runtimes/operations/getInstructionTemplates.ts";
import type { FragmentRenderer, InstructionRegistry } from "#instructions";
import type { FragmentSources } from "#project/profile";
import type { Workspace } from "#project/workspace";
import type { AgentRuntime } from "#runtimes/ports";
import type { HookRoots } from "#runtimes/types";

/**
 * Writes the files of the named skills the project lacks.
 *
 * @throws {Error} A name is unknown.
 */
export async function addAgentSkills(
  sources: {
    workspace: Workspace;
    fragments: FragmentSources;
    instructions: InstructionRegistry;
    renderer: FragmentRenderer;
    runtimes: readonly AgentRuntime[];
    roots: HookRoots;
    /**
     * Where the host sets the option `name`, as messages say it.
     */
    describeOption(name: "preferred"): string;
  },
  names: readonly string[],
) {
  const { filesystem } = sources.workspace;

  const { skills: templates } = await getInstructionTemplates(sources);

  for (const name of names) {
    if (!templates.some((template) => template.name === name)) {
      throw new Error(
        `Unknown agent skill "${name}". Available skills: ${templates
          .map((template) => {
            return template.name;
          })
          .join(", ")}`,
      );
    }
  }

  for (const template of templates) {
    if (!names.includes(template.name)) {
      continue;
    }

    for (const { file, content } of template.files) {
      if (!(await filesystem.exists(file))) {
        await filesystem.write(file, content);
      }
    }
  }
}
