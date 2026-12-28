import {
  createReporter,
  readReportText,
  renderDenseEntry,
  type Reporter,
} from "@auaust/extendo/reports";

import type { HostReporter } from "#metalbrain/hosting/ports";

/**
 * A reporter handing each report to `reporter` as text, calling only what
 * `HostReporter` declares.
 */
export function createHostedReporter(reporter: HostReporter): Reporter {
  return createReporter({
    print(entry, level) {
      const text = entry.kind === "line"
        ? readReportText(entry.text)
        : renderDenseEntry(entry).join("\n");

      if (level === "warn" || level === "error") {
        reporter.warn(text);
      } else {
        reporter.info(text);
      }
    },
  });
}
