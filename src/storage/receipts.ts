import { lstat, readdir } from "node:fs/promises";
import { join } from "node:path";
import { canonicalize } from "../domain/canonicalize.js";
import type { Receipt } from "../domain/types.js";
import { AttesthookError } from "../lib/errors.js";
import { safeRepositoryPath } from "../lib/safe-path.js";
import { readLimited } from "../lib/io.js";
import { atomicWrite } from "./atomic-write.js";

const MAX_RECEIPT_FILES = 2_048;
const MAX_RECEIPT_TOTAL_BYTES = 32 * 1024 * 1024;

export function receiptFileName(receipt: Receipt): string {
  const timestamp = receipt.execution.finishedAt.replaceAll(/[-:.TZ]/g, "");
  return `${timestamp}-${receipt.claimType}-${receipt.receiptId}.json`;
}

export async function saveReceipt(
  stateDir: string,
  receipt: Receipt,
  maxBytes: number,
): Promise<string> {
  const directory = await safeRepositoryPath(
    stateDir,
    `receipts/v1/${receipt.git.endTree}`,
    "receipt directory",
  );
  const path = join(directory, receiptFileName(receipt));
  const data = `${canonicalize(receipt)}\n`;
  if (Buffer.byteLength(data) > maxBytes)
    throw new AttesthookError(
      "Receipt exceeds configured size limit",
      3,
      "RECEIPT_OVERSIZE",
    );
  await atomicWrite(path, data);
  return path;
}

async function filesRecursive(
  directory: string,
  depth = 0,
  result: string[] = [],
): Promise<string[]> {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (depth >= 1)
        throw new AttesthookError(
          "Receipt storage contains unexpected nested directories",
          3,
          "RECEIPT_LAYOUT_INVALID",
        );
      await filesRecursive(path, depth + 1, result);
    } else if (entry.isFile() && entry.name.endsWith(".json")) {
      result.push(path);
      if (result.length > MAX_RECEIPT_FILES)
        throw new AttesthookError(
          "Receipt storage exceeds 2,048 files",
          3,
          "RECEIPT_COUNT_LIMIT",
        );
    }
  }
  return result.sort();
}

export async function loadReceipts(
  stateDir: string,
  maxBytes = 65_536,
): Promise<unknown[]> {
  const receiptRoot = await safeRepositoryPath(
    stateDir,
    "receipts/v1",
    "receipt directory",
  );
  const files = await filesRecursive(receiptRoot);
  const receipts: unknown[] = [];
  let totalBytes = 0;
  for (const file of files) {
    const info = await lstat(file);
    if (!info.isFile()) continue;
    totalBytes += info.size;
    if (totalBytes > MAX_RECEIPT_TOTAL_BYTES)
      throw new AttesthookError(
        "Receipt storage exceeds 32 MiB",
        3,
        "RECEIPT_TOTAL_LIMIT",
      );
    if (info.size > maxBytes) {
      receipts.push({
        receiptId: file.match(/([0-9A-Z]{26})\.json$/)?.[1],
        invalid: "oversize",
      });
      continue;
    }
    try {
      receipts.push(
        JSON.parse((await readLimited(file, maxBytes, "receipt")).toString()),
      );
    } catch {
      receipts.push({
        receiptId: file.match(/([0-9A-Z]{26})\.json$/)?.[1],
        invalid: "corrupt",
      });
    }
  }
  return receipts;
}
