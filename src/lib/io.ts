import { constants } from "node:fs";
import { open } from "node:fs/promises";
import { AttesthookError } from "./errors.js";

export async function readLimited(
  path: string,
  maxBytes: number,
  label: string,
): Promise<Buffer> {
  let file;
  try {
    file = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ELOOP")
      throw new AttesthookError(
        `${label} cannot be a symlink`,
        3,
        `${label.toUpperCase().replaceAll(" ", "_")}_SYMLINK`,
      );
    throw error;
  }
  try {
    const info = await file.stat();
    if (!info.isFile())
      throw new AttesthookError(
        `${label} must be a regular file`,
        3,
        `${label.toUpperCase().replaceAll(" ", "_")}_NOT_FILE`,
      );
    if (info.size > maxBytes)
      throw new AttesthookError(
        `${label} exceeds ${maxBytes} bytes`,
        3,
        `${label.toUpperCase().replaceAll(" ", "_")}_OVERSIZE`,
      );
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of file.createReadStream({
      autoClose: false,
      highWaterMark: 64 * 1024,
    })) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      size += buffer.byteLength;
      if (size > maxBytes)
        throw new AttesthookError(
          `${label} exceeds ${maxBytes} bytes`,
          3,
          `${label.toUpperCase().replaceAll(" ", "_")}_OVERSIZE`,
        );
      chunks.push(buffer);
    }
    return Buffer.concat(chunks, size);
  } finally {
    await file.close();
  }
}

export async function readStdinLimited(
  maxBytes: number,
  label: string,
): Promise<string> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.byteLength;
    if (size > maxBytes)
      throw new AttesthookError(
        `${label} exceeds ${maxBytes} bytes`,
        3,
        `${label.toUpperCase()}_OVERSIZE`,
      );
    chunks.push(buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export function parseJson(text: string, label: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new AttesthookError(
      `Invalid JSON in ${label}`,
      3,
      `${label.toUpperCase()}_JSON_INVALID`,
    );
  }
}
