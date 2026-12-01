import * as path from "path";

export interface IssueLinkTarget {
  filesDir: string;
  /** Repository in "owner/repo" format, if the target is scoped to one */
  repository?: string;
}

/** Finds the repository a task file belongs to (used to resolve `#N`). */
export function repositoryForFile(
  targets: IssueLinkTarget[],
  filePath: string,
): string | undefined {
  return targets.find(
    (target) =>
      filePath === target.filesDir ||
      filePath.startsWith(target.filesDir + path.sep),
  )?.repository;
}
