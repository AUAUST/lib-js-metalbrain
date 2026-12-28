/**
 * What a hook call's time goes to: starting Node, metalbrain's own code, the
 * project's config, the program hosting metalbrain, and the commands and requests
 * any of them waits for.
 */
export type HookPart = "node" | "metalbrain" | "config" | "host" | "external";
