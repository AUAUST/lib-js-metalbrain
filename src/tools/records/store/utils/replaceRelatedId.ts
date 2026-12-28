import { isScalar, isSeq, type YAMLMap } from "yaml";

/**
 * Replaces `from` by `to`, or removes it, among the entries `node` names as
 * related, never naming itself; the list goes once empty.
 *
 * @returns Whether `node` named `from`.
 */
export function replaceRelatedId(
  node: YAMLMap,
  from: string,
  to?: string,
): boolean {
  const related = node.get("related");

  if (!isSeq(related)) {
    return false;
  }

  const ids = related.items.map((item) => {
    return isScalar(item) ? item.value : item;
  });

  if (!ids.includes(from)) {
    return false;
  }

  const kept = ids.filter((id) => id !== from);

  if (to !== undefined && to !== node.get("id") && !kept.includes(to)) {
    kept.push(to);
  }

  if (kept.length === 0) {
    node.delete("related");
  } else {
    related.items = kept;
  }

  return true;
}
