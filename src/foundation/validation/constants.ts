import { pipe, regex, string, type GenericSchema } from "valibot";

/**
 * Accepts a host, or `*.` and a domain for every host below it, either with an
 * optional port: a `*` anywhere else would match nothing.
 */
export const sitePatternSchema: GenericSchema<string> = pipe(
  string(),
  regex(
    /^(?:\*\.)?[\w-]+(?:\.[\w-]+)*(?::\d{1,5})?$/u,
    "Expected a host such as `example.com`, `*.example.com` or `example.com:8443`, without scheme or path",
  ),
);
