import type {
  AgentEntry,
  FragmentRenderer,
  GuideEntry,
  InstructionEntry,
} from "#instructions/ports";
import type {
  InstructionRegistry,
  InstructionText,
  RegisteredInstruction,
} from "#instructions/types";

type TemplateEntry = Exclude<InstructionEntry, AgentEntry | GuideEntry>;

function isKind<Kind extends TemplateEntry["kind"]>(kind: Kind) {
  return (
    registered: RegisteredInstruction,
  ): registered is RegisteredInstruction<
    Extract<TemplateEntry, { kind: Kind }>
  > => {
    return registered.entry.kind === kind;
  };
}

/**
 * The active registry entries of an installed kind but agents, in registry order,
 * each with its title, description and text, and its body once a renderer is
 * given, empty without one. `conditional` marks an entry a host contributed or
 * the condition of one written with markers gates.
 *
 * @throws {Error} A body's frontmatter holds more than its title and description.
 */
export async function getRegisteredTemplates<
  Kind extends TemplateEntry["kind"],
>(
  kind: Kind,
  {
    instructions,
    renderer,
    supporting = false,
  }: {
    instructions: InstructionRegistry;
    renderer?: FragmentRenderer | undefined;
    /**
     * Also lists, for each entry, the files its package ships in the directory
     * named after it or it reads, rendered alike.
     */
    supporting?: boolean;
  },
) {
  const registered = instructions.filter(isKind(kind)).filter(({ active }) => {
    return active;
  });

  async function render(text: InstructionText) {
    return renderer === undefined ? "" : renderer.renderText(text);
  }

  return Promise.all(
    registered.map(async (instruction) => {
      const { entry, source, reference, text, contributed } = instruction;

      const { title, description } = await instruction.describe();

      const supportingTexts = supporting
        ? await instruction.listSupporting()
        : [];

      return {
        ...entry,
        default: entry.default ?? false,
        title,
        description,
        source,
        reference,
        text,
        conditional: (
          contributed || (!("document" in text) && entry.when !== undefined)
        ),
        body: await render(text),
        supporting: await Promise.all(
          supportingTexts.map(async (supported) => {
            return { ...supported, body: await render(supported.text) };
          }),
        ),
      };
    }),
  );
}
