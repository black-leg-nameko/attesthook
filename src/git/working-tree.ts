import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { AttesthookError } from "../lib/errors.js";
import { git } from "./repository.js";

export interface GitSnapshot {
  objectFormat: "sha1" | "sha256";
  headCommit: string | null;
  tree: string;
}

async function rejectDirtySubmodules(root: string): Promise<void> {
  const listed = await git(["submodule", "status", "--recursive"], root);
  if (listed.exitCode !== 0)
    throw new AttesthookError(
      "Unable to inspect submodules",
      3,
      "SUBMODULE_INSPECTION_FAILED",
    );
  if (!listed.stdout.trim()) return;
  const check = await git(
    [
      "submodule",
      "foreach",
      "--recursive",
      'git diff --quiet --ignore-submodules=none && git diff --cached --quiet --ignore-submodules=none && test -z "$(git ls-files --others --exclude-standard)"',
    ],
    root,
  );
  if (check.exitCode !== 0)
    throw new AttesthookError(
      "Dirty submodules cannot be attested in P0",
      3,
      "DIRTY_SUBMODULE",
    );
}

export async function snapshotWorkingTree(root: string): Promise<GitSnapshot> {
  await rejectDirtySubmodules(root);
  const temporaryDirectory = await mkdtemp(join(tmpdir(), "attesthook-index-"));
  const indexPath = join(temporaryDirectory, "index");
  try {
    const head = await git(["rev-parse", "--verify", "HEAD"], root);
    const headCommit = head.exitCode === 0 ? head.stdout.trim() : null;
    const env = { GIT_INDEX_FILE: indexPath };
    const readTree = await git(
      headCommit ? ["read-tree", "HEAD"] : ["read-tree", "--empty"],
      root,
      env,
    );
    if (readTree.exitCode !== 0)
      throw new AttesthookError(
        `git read-tree failed: ${readTree.stderr.trim()}`,
        3,
        "GIT_SNAPSHOT_FAILED",
      );
    const add = await git(["add", "-A", "--", "."], root, env);
    if (add.exitCode !== 0)
      throw new AttesthookError(
        `git add to temporary index failed: ${add.stderr.trim()}`,
        3,
        "GIT_SNAPSHOT_FAILED",
      );
    const tree = await git(["write-tree"], root, env);
    if (tree.exitCode !== 0)
      throw new AttesthookError(
        `git write-tree failed: ${tree.stderr.trim()}`,
        3,
        "GIT_SNAPSHOT_FAILED",
      );
    const objectFormatResult = await git(
      ["rev-parse", "--show-object-format"],
      root,
    );
    const objectFormat =
      objectFormatResult.stdout.trim() === "sha256" ? "sha256" : "sha1";
    return { objectFormat, headCommit, tree: tree.stdout.trim() };
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
}
