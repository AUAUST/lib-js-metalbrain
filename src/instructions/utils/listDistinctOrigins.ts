import { keyByToMap } from "@auaust/toolkit/iterable";

/**
 * Each place texts are looked up in once, by its address.
 */
export function listDistinctOrigins(origins: Iterable<URL>): readonly URL[] {
  return [...keyByToMap(origins, ({ href }) => href).values()];
}
