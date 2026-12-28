import type { LinkedCheckout } from "#tools/planning/contract";
import type { SourceComment } from "#tools/records/debt";
import type { Directory, File, PackageName } from "#types";
import type { HookGuards } from "#workflows/config/ports/HookGuards.ts";

/**
 * The answers only the program hosting metalbrain can give, each optional. One
 * whose arguments or answer change for a host takes a new name, as hosts keep
 * giving the former one.
 */
export interface HostFunctions extends HookGuards {
  /**
   * The comments of the project's handwritten sources. Without it, `debt`
   * fails, naming it.
   */
  listComments?(): readonly SourceComment[] | Promise<readonly SourceComment[]>;
  /**
   * The lint reports of an edited `file`, an absolute path, no fix settles, or
   * `undefined`. Without it, there is none.
   */
  lintEdit?(file: File): string | undefined | Promise<string | undefined>;
  /**
   * The endings, such as `.ts` or `package.json`, of every file name `lintEdit`
   * can report on: it is not asked about a file ending otherwise. They are
   * written into the project's hooks at its next sync. Without it, `lintEdit` is
   * asked about every edited file.
   */
  listLintedEndings?(): readonly string[] | Promise<readonly string[]>;
  /**
   * `content` formatted as the project's `file` is. Without it, content is
   * written as it is.
   */
  format?(content: string, file: File): string | Promise<string>;
  /**
   * The checkouts linked to the one at `root`, by package name. Without
   * it, none is linked.
   */
  listLinkedCheckouts?(
    root: Directory,
  ):
    | Readonly<Record<string, LinkedCheckout>>
    | Promise<Readonly<Record<string, LinkedCheckout>>>;
  /**
   * The directory keeping the cache `name`. Without it, the folder of that name
   * in `.cache`, in `node_modules`.
   */
  locateCache?(name: string): Directory | Promise<Directory>;
  /**
   * Where the project sets metalbrain's option `name`, such as `preferred` or
   * `github.repository`, as messages say it, or `undefined` for one its metalbrain
   * config sets. Without it, each is said to be set there.
   */
  describeOption?(name: string): string | undefined;
  /**
   * The absolute path of the module the listed package `name` exports as `path`,
   * without `./`, or `undefined` for the installed one. Without it, each is the
   * installed one, the file its `package.json` exports.
   */
  locateExport?(
    name: PackageName,
    path: string,
  ): File | undefined | Promise<File | undefined>;
}
