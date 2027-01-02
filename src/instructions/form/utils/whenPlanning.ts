import { planningCondition } from "#instructions/constants";
import type { DocumentPart } from "#instructions/form/types";

/**
 * The slot deciding a region kept while the project plans.
 */
export function whenPlanning(): DocumentPart {
  return planningCondition;
}
