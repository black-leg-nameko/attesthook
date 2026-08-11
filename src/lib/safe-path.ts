import { lstat } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { AttesthookError } from "./errors.js";

function pathError(label: string, reason: string): AttesthookError {
  return new AttesthookError(
    `${label} must stay inside the repository without symlink components`,
    3,
    reason,
  );
}

export function resolveRepositoryPath(
  root: string,
  input: string,
  label: string,
): string {
  if (!input || input.includes("\0") || isAbsolute(input))
    throw pathError(label, "REPOSITORY_PATH_UNSAFE");
  const rootPath = resolve(root);
  const target = resolve(rootPath, input);
  const fromRoot = relative(rootPath, target);
  if (
    fromRoot === ".." ||
    fromRoot.startsWith(`..${sep}`) ||
    isAbsolute(fromRoot)
  )
    throw pathError(label, "REPOSITORY_PATH_ESCAPE");
  return target;
}

export async function assertNoSymlinkComponents(
  root: string,
  target: string,
  label: string,
): Promise<void> {
  const rootPath = resolve(root);
  const targetPath = resolve(target);
  const fromRoot = relative(rootPath, targetPath);
  if (
    fromRoot === ".." ||
    fromRoot.startsWith(`..${sep}`) ||
    isAbsolute(fromRoot)
  )
    throw pathError(label, "REPOSITORY_PATH_ESCAPE");
  if (!fromRoot) return;
  let current = rootPath;
  for (const component of fromRoot.split(sep)) {
    current = resolve(current, component);
    try {
      const info = await lstat(current);
      if (info.isSymbolicLink())
        throw pathError(label, "REPOSITORY_PATH_SYMLINK");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
      throw error;
    }
  }
}

export async function safeRepositoryPath(
  root: string,
  input: string,
  label: string,
): Promise<string> {
  const target = resolveRepositoryPath(root, input, label);
  await assertNoSymlinkComponents(root, target, label);
  return target;
}
