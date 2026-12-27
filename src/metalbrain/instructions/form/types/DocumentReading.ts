import type { ReadNeed } from "#metalbrain/instructions/types";

/**
 * A document an instruction's readers read: the package holding it, its path
 * among that package's texts without `.md`, and when they read it.
 */
export interface DocumentReading {
  readonly package: string;
  readonly text: string;
  readonly need: ReadNeed;
}
