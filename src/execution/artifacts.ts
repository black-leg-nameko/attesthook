import { constants } from "node:fs";
import { createHash, type Hash } from "node:crypto";
import { lstat, open, opendir, realpath } from "node:fs/promises";
import { isAbsolute, posix, relative, resolve, sep } from "node:path";
import type { ArtifactReceipt } from "../domain/types.js";
import { AttesthookError } from "../lib/errors.js";
import { assertNoSymlinkComponents } from "../lib/safe-path.js";

const MAX_ENTRIES = 10_000;
const MAX_FILE_BYTES = 50 * 1024 * 1024;
const MAX_TOTAL_BYTES = 100 * 1024 * 1024;

export function normalizeArtifactPath(path: string): string {
  if (!path || path.includes("\0") || isAbsolute(path))
    throw new AttesthookError(
      "Artifact path must be repository-relative and NUL-free",
      3,
      "ARTIFACT_PATH_UNSAFE",
    );
  const normalized = posix.normalize(path.replaceAll("\\", "/"));
  if (normalized === ".." || normalized.startsWith("../"))
    throw new AttesthookError(
      "Artifact path escapes the repository",
      3,
      "ARTIFACT_PATH_ESCAPE",
    );
  return normalized.replace(/^\.\//, "");
}

async function assertInside(root: string, path: string): Promise<string> {
  const resolvedRoot = await realpath(root);
  const resolved = await realpath(resolve(root, path));
  if (
    resolved !== resolvedRoot &&
    !resolved.startsWith(`${resolvedRoot}${sep}`)
  ) {
    throw new AttesthookError(
      "Artifact escapes the repository through a symlink",
      3,
      "ARTIFACT_SYMLINK_ESCAPE",
    );
  }
  return resolved;
}

async function collectPaths(
  root: string,
  absolute: string,
  entries: string[],
): Promise<void> {
  const directory = await opendir(absolute);
  const children = [];
  for await (const child of directory) children.push(child);
  children.sort((a, b) => Buffer.from(a.name).compare(Buffer.from(b.name)));
  for (const child of children) {
    const childPath = resolve(absolute, child.name);
    const info = await lstat(childPath);
    if (info.isSymbolicLink())
      throw new AttesthookError(
        "Directory artifacts cannot contain symlinks",
        3,
        "ARTIFACT_SYMLINK",
      );
    if (info.isDirectory()) await collectPaths(root, childPath, entries);
    else if (info.isFile()) {
      entries.push(relative(root, childPath).split(sep).join("/"));
      if (entries.length > MAX_ENTRIES)
        throw new AttesthookError(
          "Artifact contains more than 10,000 entries",
          3,
          "ARTIFACT_ENTRY_LIMIT",
        );
    }
  }
}

async function hashRegularFile(
  absolute: string,
  hash: Hash,
  totalBefore: number,
  includeSize: boolean,
): Promise<number> {
  let file;
  try {
    file = await open(
      absolute,
      constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0),
    );
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ELOOP")
      throw new AttesthookError(
        "Artifact changed into a symlink while hashing",
        3,
        "ARTIFACT_SYMLINK",
      );
    throw error;
  }
  try {
    const info = await file.stat();
    if (!info.isFile())
      throw new AttesthookError(
        "Artifact must remain a regular file while hashing",
        3,
        "ARTIFACT_CHANGED",
      );
    if (info.size > MAX_FILE_BYTES)
      throw new AttesthookError(
        "Artifact file exceeds 50 MiB",
        3,
        "ARTIFACT_OVERSIZE",
      );
    if (totalBefore + info.size > MAX_TOTAL_BYTES)
      throw new AttesthookError(
        "Artifact directory exceeds 100 MiB",
        3,
        "ARTIFACT_TOTAL_LIMIT",
      );
    if (includeSize) hash.update(`${info.size}\0`);
    let bytesRead = 0;
    for await (const chunk of file.createReadStream({
      autoClose: false,
      highWaterMark: 64 * 1024,
    })) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      bytesRead += buffer.byteLength;
      if (bytesRead > info.size || bytesRead > MAX_FILE_BYTES)
        throw new AttesthookError(
          "Artifact changed size while hashing",
          3,
          "ARTIFACT_CHANGED",
        );
      hash.update(buffer);
    }
    if (bytesRead !== info.size)
      throw new AttesthookError(
        "Artifact changed size while hashing",
        3,
        "ARTIFACT_CHANGED",
      );
    return bytesRead;
  } finally {
    await file.close();
  }
}

export async function hashArtifact(
  root: string,
  inputPath: string,
): Promise<ArtifactReceipt> {
  const path = normalizeArtifactPath(inputPath);
  await assertNoSymlinkComponents(root, resolve(root, path), "artifact path");
  const absolute = await assertInside(root, path);
  const info = await lstat(absolute);
  if (info.isSymbolicLink())
    throw new AttesthookError(
      "Symlink artifacts are not allowed",
      3,
      "ARTIFACT_SYMLINK",
    );
  if (info.isFile()) {
    const hash = createHash("sha256");
    const sizeBytes = await hashRegularFile(absolute, hash, 0, false);
    return {
      path,
      kind: "file",
      sha256: hash.digest("hex"),
      sizeBytes,
    };
  }
  if (!info.isDirectory())
    throw new AttesthookError(
      "Unsupported artifact kind",
      3,
      "ARTIFACT_KIND_UNSUPPORTED",
    );
  const entries: string[] = [];
  await collectPaths(root, absolute, entries);
  entries.sort((a, b) => Buffer.from(a).compare(Buffer.from(b)));
  let total = 0;
  const hash = createHash("sha256");
  for (const entry of entries) {
    hash.update(`${entry}\0`);
    total += await hashRegularFile(resolve(root, entry), hash, total, true);
  }
  return {
    path,
    kind: "directory",
    sha256: hash.digest("hex"),
    sizeBytes: total,
  };
}

export async function hashArtifacts(
  root: string,
  paths: string[],
): Promise<ArtifactReceipt[]> {
  if (paths.length > 32)
    throw new AttesthookError(
      "At most 32 artifacts are supported",
      3,
      "ARTIFACT_COUNT_LIMIT",
    );
  const normalized = paths.map(normalizeArtifactPath);
  if (new Set(normalized).size !== normalized.length)
    throw new AttesthookError(
      "Duplicate artifact path",
      3,
      "ARTIFACT_DUPLICATE",
    );
  const result: ArtifactReceipt[] = [];
  let total = 0;
  for (const path of normalized) {
    const artifact = await hashArtifact(root, path);
    total += artifact.sizeBytes;
    if (total > MAX_TOTAL_BYTES)
      throw new AttesthookError(
        "Artifacts exceed 100 MiB in total",
        3,
        "ARTIFACT_TOTAL_LIMIT",
      );
    result.push(artifact);
  }
  return result;
}

export async function verifyArtifacts(
  root: string,
  expected: ArtifactReceipt[],
): Promise<boolean> {
  try {
    const current = await hashArtifacts(
      root,
      expected.map((artifact) => artifact.path),
    );
    return current.every((artifact, index) => {
      const wanted = expected[index]!;
      return (
        artifact.kind === wanted.kind &&
        artifact.sha256 === wanted.sha256 &&
        artifact.sizeBytes === wanted.sizeBytes
      );
    });
  } catch {
    return false;
  }
}
