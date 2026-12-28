import {
  renderOptionPath,
  type Finding,
  type OptionPath,
} from "@auaust/nexus/options";

export function createOptionWarning({
  kind,
  source,
  option,
  reason,
}: {
  readonly kind: "unknown" | "unmatched";
  readonly source: string;
  readonly option: OptionPath;
  readonly reason: string;
}): Finding {
  return {
    key: JSON.stringify([kind, source, option]),
    kind,
    severity: "warning",
    source,
    option,
    reason,
    message: `${source}: ${renderOptionPath(option)} ${reason}`,
  };
}
