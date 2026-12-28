import { createDisclosurePolicy } from "#workflows/commands";
import { openedProjects } from "#workflows/hosting/services/openedProjects.ts";
import type { HostedProject } from "#workflows/hosting/types";

/**
 * Why `text` may not be written in `project`, or `undefined` when it may: a
 * public repository never names one not stated public.
 */
export async function findDisclosure(
  project: HostedProject,
  {
    subject,
    text,
  }: {
    /**
     * What the text is, opening the reason, such as `The commit message`.
     */
    readonly subject: string;
    /**
     * What would be written.
     */
    readonly text: string;
  },
): Promise<string | undefined> {
  const policy = createDisclosurePolicy(openedProjects.read(project));

  return policy.findRefusal(subject, { text });
}
