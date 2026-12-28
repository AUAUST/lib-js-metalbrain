const units = ["B", "kB", "MB", "GB", "TB"];

const step = 1000;

/**
 * `bytes` in the largest unit it reaches, with one decimal.
 */
export function formatBytes(bytes: number): string {
  const power = bytes < step
    ? 0
    : Math.min(
        Math.floor(Math.log10(bytes) / Math.log10(step)),
        units.length - 1,
      );

  return `${Number((bytes / step ** power).toFixed(1))} ${units[power] ?? ""}`;
}
