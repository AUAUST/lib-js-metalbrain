import type { DisclosurePolicy } from "#metalbrain/records";

/**
 * A disclosure policy refusing no reference and naming no origin.
 */
export const discloseAnything: DisclosurePolicy = {
  findRefusal: () => Promise.resolve(undefined),
  nameOrigin: () => Promise.resolve(undefined),
};
