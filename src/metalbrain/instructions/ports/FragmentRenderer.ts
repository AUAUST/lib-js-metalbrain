import type {
  InstructionText,
  SkillRendering,
} from "#metalbrain/instructions/types";
import type { File } from "#types";

/**
 * Renders instruction fragments.
 */
export interface FragmentRenderer {
  /**
   * Renders a fragment's body, read from `source`; given a skill, it also fills
   * the blocks naming the skill's supporting and shared files.
   */
  render(body: string, source: File, skill?: SkillRendering): Promise<string>;
  /**
   * Renders the body of an instruction text, whichever form it is written in.
   */
  renderText(text: InstructionText, skill?: SkillRendering): Promise<string>;
}
