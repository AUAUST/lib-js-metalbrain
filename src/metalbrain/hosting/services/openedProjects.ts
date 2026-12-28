import type { ProjectSource } from "#metalbrain/commands";
import type { HostedProject } from "#metalbrain/hosting/types";

const sources = new WeakMap<HostedProject, ProjectSource>();

/**
 * What each project handed to a host is read from, as long as the host holds it.
 */
export const openedProjects = {
  /**
   * A handle on the project of `source`.
   */
  open(source: ProjectSource): HostedProject {
    const project = Object.freeze({ root: source.root });

    sources.set(project, source);

    return project;
  },
  /**
   * @throws {TypeError} `openProject` did not give `project`.
   */
  read(project: HostedProject): ProjectSource {
    const source = sources.get(project);

    if (source === undefined) {
      throw new TypeError(
        "Expected the project `openProject` of this entry answered",
      );
    }

    return source;
  },
} as const;
