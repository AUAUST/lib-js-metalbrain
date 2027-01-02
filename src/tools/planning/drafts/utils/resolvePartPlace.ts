import { keys } from "@auaust/toolkit/object";

import { locateEntry } from "#tools/planning/contract";
import {
  chainSeparator,
  entrySections,
} from "#tools/planning/contract/constants";
import type { PartPlace } from "#tools/planning/drafts/types";

/**
 * The list `name` names, as `Decisions`, `decision` or `Decisions › <heading>`.
 *
 * @throws {Error} When its section holds no numbered part.
 */
export function resolvePartPlace(name: string): PartPlace {
  const [written = "", group] = name.split(chainSeparator, 2);

  const sections = keys(entrySections);

  const input = written.trim().toLowerCase();

  const section = sections.find((candidate) => {
    return [input, `${input}s`].includes(candidate.toLowerCase());
  });

  if (section === undefined) {
    throw new Error(
      `${written} holds no numbered parts, only ${sections.join(", ")} do: edit it in the draft's file`,
    );
  }

  return {
    section,
    group: group?.trim(),
    where: locateEntry(section, { group: group?.trim() }),
  };
}
