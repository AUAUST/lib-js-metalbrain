import {
  getRegisteredTemplates,
  getSharedFiles,
  type FragmentRenderer,
  type InstructionRegistry,
} from "#instructions";
import { skillFileName } from "#runtimes/constants";
import type { FragmentSources } from "#project/profile";
import type { Directory } from "#types";

export async function getSkillDefinitions(config: {
  instructions: InstructionRegistry;
  render?: {
    renderer: FragmentRenderer;
    skillsDirectory: Directory;
    fragments: FragmentSources;
  };
}) {
  const { instructions, render } = config;

  const templates = await getRegisteredTemplates("skill", {
    instructions,
    supporting: true,
  });

  const shared = render === undefined
    ? []
    : await getSharedFiles({ fragments: render.fragments, instructions });

  return Promise.all(
    templates.map(async ({ invocation = "implicit", ...template }) => {
      for (const { name, source } of template.supporting) {
        if (name === skillFileName) {
          throw new Error(
            `Skill "${template.name}" ships a supporting file named ${skillFileName}: ${source}`,
          );
        }
      }

      if (render === undefined) {
        return {
          ...template,
          invocation,
        };
      }

      const { renderer, skillsDirectory } = render;

      const files = template.supporting.map(({ name }) => name);

      const referenced: string[] = [];

      const skill = {
        directory: skillsDirectory,
        skill: template.name,
        files,
        shared: shared.map(({ name }) => name),
        onSharedFile: (file: string) => {
          referenced.push(file);
        },
      };

      const supporting = await Promise.all(
        template.supporting.map(async (supported) => {
          return {
            ...supported,
            body: await renderer.renderText(supported.text, skill),
          };
        }),
      );

      const body = await renderer.renderText(template.text, skill);

      const sharedCopies = new Map<
        string,
        (typeof shared)[number] & { readonly body: string }
      >();

      for (
        let file = referenced.shift();
        file !== undefined;
        file = referenced.shift()
      ) {
        if (sharedCopies.has(file)) {
          continue;
        }

        const copied = shared.find(({ name }) => name === file);

        if (copied === undefined) {
          throw new Error(
            `No origin ships the shared file ${file} the skill "${template.name}" reads`,
          );
        }

        const { name, source, text, reads } = copied;

        if (name === skillFileName || files.includes(name)) {
          throw new Error(
            `Shared file ${name} collides with a file of skill "${template.name}": ${source}`,
          );
        }

        referenced.push(...reads);

        sharedCopies.set(file, {
          ...copied,
          body: await renderer.renderText(text, skill),
        });
      }

      return {
        ...template,
        invocation,
        body,
        supporting: [...supporting, ...sharedCopies.values()],
      };
    }),
  );
}
