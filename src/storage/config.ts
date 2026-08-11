import { validateConfig } from "../domain/schemas.js";
import type { Config } from "../domain/types.js";
import { AttesthookError } from "../lib/errors.js";
import { readLimited } from "../lib/io.js";
import { safeRepositoryPath } from "../lib/safe-path.js";

export async function loadConfig(root: string): Promise<Config> {
  const path = await safeRepositoryPath(
    root,
    ".attesthook/config.json",
    "config path",
  );
  let data: Buffer;
  try {
    data = await readLimited(path, 64 * 1024, "config");
  } catch (error) {
    if (error instanceof AttesthookError) throw error;
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    throw new AttesthookError(
      "Missing .attesthook/config.json; run attesthook init",
      3,
      "CONFIG_MISSING",
    );
  }
  let value: unknown;
  try {
    value = JSON.parse(data.toString("utf8"));
  } catch {
    throw new AttesthookError(
      "Config is not valid JSON",
      3,
      "CONFIG_JSON_INVALID",
    );
  }
  return validateConfig(value);
}
