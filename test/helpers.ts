import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { git } from "../src/git/repository.js";
import { atomicWrite } from "../src/storage/atomic-write.js";
import type { Config } from "../src/domain/types.js";

export const TEST_CONFIG: Config = {
  $schema: "https://attesthook.dev/schemas/config-v1.json",
  schemaVersion: "attesthook.config/v1",
  claims: {
    tests: {
      argv: ["node", "-e", "process.exit(0)"],
      maxAgeSeconds: 600,
      timeoutSeconds: 10,
    },
    build: {
      argv: ["node", "-e", "process.exit(0)"],
      maxAgeSeconds: 600,
      timeoutSeconds: 10,
    },
  },
  policy: { mode: "claims-only", maxStopRetries: 1 },
  storage: { retentionDays: 7, maxReceiptBytes: 65_536, previewBytes: 4_096 },
};

export async function tempGitRepo(
  config = TEST_CONFIG,
): Promise<{ root: string; cleanup: () => Promise<void> }> {
  const root = await mkdtemp(join(tmpdir(), "attesthook-test-"));
  await git(["init", "-q"], root);
  await git(["config", "user.email", "test@attesthook.dev"], root);
  await git(["config", "user.name", "attesthook test"], root);
  await atomicWrite(
    join(root, ".attesthook", "config.json"),
    `${JSON.stringify(config, null, 2)}\n`,
  );
  await atomicWrite(
    join(root, ".attesthook", ".gitignore"),
    "receipts/\nmetrics/\ntmp/\n",
  );
  await atomicWrite(join(root, "tracked.txt"), "initial\n");
  await git(["add", "."], root);
  await git(["commit", "-qm", "initial"], root);
  return {
    root,
    cleanup: async () => await rm(root, { recursive: true, force: true }),
  };
}
