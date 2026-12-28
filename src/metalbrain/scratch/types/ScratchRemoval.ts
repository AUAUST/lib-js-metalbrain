import type { ScratchContent } from "#metalbrain/scratch/types/ScratchContent.ts";
import type { ScratchCopy } from "#metalbrain/scratch/types/ScratchCopy.ts";
import type { UnsavedWork } from "#metalbrain/scratch/types/UnsavedWork.ts";

/**
 * What removing a scratch copy would delete.
 */
export interface ScratchRemoval {
  readonly copy: ScratchCopy;
  readonly content: ScratchContent;
  readonly unsaved: UnsavedWork;
  /**
   * Digest of the copy and its unsaved work, which confirms this preview only.
   */
  readonly stamp: string;
}
