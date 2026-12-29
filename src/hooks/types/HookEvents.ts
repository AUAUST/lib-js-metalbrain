import type { HookMoment } from "#hooks/types/HookMoment.ts";
import type { Files } from "#types";

/**
 * The events of an agent's run answers wait for, each with the `moment` it carries
 * and the plain data `when` an answer states the moments it applies to by.
 */
export interface HookEvents {
  /**
   * A shell command is about to run.
   */
  readonly command: {
    readonly moment: HookMoment & {
      readonly command: string;
      /**
       * The name of the shell about to run it, absent when unknown.
       */
      readonly shell?: string | undefined;
    };
    /**
     * Either one matching is enough.
     */
    readonly when: {
      /**
       * Program names or whole arguments.
       */
      readonly words?: readonly string[];
      /**
       * The source of a regular expression.
       */
      readonly pattern?: string;
    };
  };
  /**
   * An agent is about to be sent.
   */
  readonly dispatch: {
    readonly moment: HookMoment & {
      readonly role: string;
      readonly brief: string;
      readonly isolated: boolean;
    };
    readonly when: { readonly isolated?: boolean };
  };
  /**
   * Files were edited.
   */
  readonly edit: {
    readonly moment: HookMoment & { readonly files: Files };
    readonly when: {
      /**
       * File name endings, one file holding one being enough.
       */
      readonly endings?: readonly string[];
    };
  };
  /**
   * A run is about to stop.
   */
  readonly stop: {
    readonly moment: HookMoment & {
      /**
       * The absolute paths of the uncommitted files the run changed itself, or,
       * outside a Git checkout, of the project's files its edit tools wrote.
       */
      listChangedFiles(): Promise<Files>;
    };
    readonly when: Readonly<Record<never, never>>;
  };
}
