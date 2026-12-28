import type { DraftSettler } from "#tools/planning/host";
import type { ProjectSource } from "#workflows/commands/ports";

/**
 * Formats and settles planning's writes as `source` does.
 */
export function createDraftSettler(source: ProjectSource): DraftSettler {
  return {
    async formatContent(content, path) {
      return source.host.format?.(content, path);
    },
    async formatWrites() {
      await source.formatWrites();
    },
    async settle() {
      await source.flushWrites();
    },
  };
}
