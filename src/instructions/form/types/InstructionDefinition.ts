import type { FactPart } from "#instructions/form/types/FactPart.ts";
import type { InstructionDocument } from "#instructions/form/types/InstructionDocument.ts";
import type {
  AgentEntry,
  GuideEntry,
  RuleEntry,
  SectionEntry,
  SkillEntry,
} from "#instructions/ports";

type Stated = "body" | "paths" | "readings" | "when";

interface Described {
  readonly title: string;
  readonly description: string;
}

interface Bodied {
  readonly body: InstructionDocument;
}

/**
 * An instruction defined in code, as plain data: what its entry states, its
 * frontmatter and its body.
 */
export type InstructionDefinition =
  | (Omit<SectionEntry, Stated> & Described & Bodied)
  | (Omit<RuleEntry, Stated> &
      Described &
      Bodied & {
        /**
         * The globs the rule applies to, every file without them; once they
         * resolve to none, the rule is left out.
         */
        readonly paths?: readonly (string | FactPart)[] | undefined;
      })
  | (Omit<SkillEntry, Stated> & Described & Bodied)
  | (Omit<AgentEntry, Stated> & Bodied)
  | (Omit<GuideEntry, Stated> & Described & Bodied);
