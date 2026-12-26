import type { DisclosurePolicy } from "#metalbrain/records";

/**
 * A disclosure policy refusing no reference, withholding no repository and
 * naming no origin.
 */
export const discloseAnything: DisclosurePolicy = {
  findRefusal: () => Promise.resolve(undefined),
  isWithheld: () => Promise.resolve(false),
  nameOrigin: () => Promise.resolve(undefined),
};
