import { access } from "node:fs/promises";
import { join } from "node:path";
import type { ClaimType } from "../domain/types.js";
import { AttesthookError } from "../lib/errors.js";
import { readLimited } from "../lib/io.js";
import { safeRepositoryPath } from "../lib/safe-path.js";

const LOCKFILES = [
  ["pnpm-lock.yaml", "pnpm"],
  ["package-lock.json", "npm"],
  ["yarn.lock", "yarn"],
  ["bun.lock", "bun"],
  ["bun.lockb", "bun"],
] as const;

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

export async function detectPackage(root: string): Promise<{
  packageJson: Record<string, unknown> | null;
  packageManager: string | null;
  commands: Partial<Record<ClaimType, string[]>>;
}> {
  const packagePath = await safeRepositoryPath(
    root,
    "package.json",
    "package.json path",
  );
  if (!(await exists(packagePath)))
    return { packageJson: null, packageManager: null, commands: {} };
  let packageJson: Record<string, unknown>;
  try {
    packageJson = JSON.parse(
      (await readLimited(packagePath, 1024 * 1024, "package.json")).toString(
        "utf8",
      ),
    ) as Record<string, unknown>;
  } catch {
    throw new AttesthookError(
      "package.json is not valid JSON",
      3,
      "PACKAGE_JSON_INVALID",
    );
  }
  const found = [];
  for (const [file, manager] of LOCKFILES)
    if (await exists(join(root, file))) found.push(manager);
  const managers = [...new Set(found)];
  if (managers.length > 1)
    throw new AttesthookError(
      "Multiple package-manager lockfiles found; remove ambiguity or configure argv explicitly",
      3,
      "PACKAGE_MANAGER_AMBIGUOUS",
    );
  let packageManager = managers[0] ?? null;
  if (!packageManager && typeof packageJson.packageManager === "string")
    packageManager = packageJson.packageManager.split("@")[0] ?? null;
  packageManager ??= "npm";
  const scripts =
    packageJson.scripts && typeof packageJson.scripts === "object"
      ? (packageJson.scripts as Record<string, unknown>)
      : {};
  const commands: Partial<Record<ClaimType, string[]>> = {};
  if (
    typeof scripts.test === "string" &&
    !/echo\s+["']?Error: no test specified/i.test(scripts.test)
  ) {
    commands.tests =
      packageManager === "npm" ? ["npm", "test"] : [packageManager, "test"];
  }
  if (typeof scripts.build === "string")
    commands.build =
      packageManager === "npm"
        ? ["npm", "run", "build"]
        : [packageManager, "build"];
  return { packageJson, packageManager, commands };
}
