import { readdir, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import { safeRepositoryPath } from "../lib/safe-path.js";

async function prune(directory: string, cutoff: number): Promise<void> {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
    throw error;
  }
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await prune(path, cutoff);
    else if (entry.isFile() && (await stat(path)).mtimeMs < cutoff)
      await rm(path);
  }
}

export async function garbageCollect(
  stateDir: string,
  retentionDays: number,
): Promise<void> {
  const cutoff = Date.now() - retentionDays * 86_400_000;
  const receipts = await safeRepositoryPath(
    stateDir,
    "receipts",
    "receipt directory",
  );
  const metrics = await safeRepositoryPath(
    stateDir,
    "metrics",
    "metrics directory",
  );
  await Promise.all([prune(receipts, cutoff), prune(metrics, cutoff)]);
}
