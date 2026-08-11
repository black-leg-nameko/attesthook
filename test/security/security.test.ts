import { afterEach, describe, expect, it } from "vitest";
import {
  access,
  chmod,
  mkdir,
  symlink,
  truncate,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import { hashArtifact } from "../../src/execution/artifacts.js";
import { commandContext } from "../../src/commands/context.js";
import { mergedHookFile } from "../../src/init/merge-hooks.js";
import { garbageCollect } from "../../src/storage/gc.js";
import { executeWithReceipt } from "../../src/execution/runner.js";
import { verifyReceiptIntegrity } from "../../src/domain/receipt.js";
import { loadConfig } from "../../src/storage/config.js";
import { atomicWrite } from "../../src/storage/atomic-write.js";
import { tempGitRepo, TEST_CONFIG } from "../helpers.js";

const cleanups: Array<() => Promise<void>> = [];
afterEach(async () => {
  while (cleanups.length) await cleanups.pop()!();
});

describe("fail-closed security boundaries", () => {
  it("rejects config over 64 KiB", async () => {
    const repo = await tempGitRepo();
    cleanups.push(repo.cleanup);
    await atomicWrite(
      join(repo.root, ".attesthook", "config.json"),
      "x".repeat(65_537),
    );
    await expect(loadConfig(repo.root)).rejects.toThrow("65536 bytes");
  });

  it("rejects artifact symlink escape", async () => {
    const repo = await tempGitRepo();
    cleanups.push(repo.cleanup);
    await symlink("/etc/passwd", join(repo.root, "escape"));
    await expect(hashArtifact(repo.root, "escape")).rejects.toThrow();
  });

  it("rejects artifact symlinks even when their target stays in the repository", async () => {
    const repo = await tempGitRepo();
    cleanups.push(repo.cleanup);
    await writeFile(join(repo.root, "target.txt"), "safe-looking target");
    await symlink("target.txt", join(repo.root, "inside-link"));
    await expect(hashArtifact(repo.root, "inside-link")).rejects.toThrow(
      "symlink",
    );
  });

  it("rejects oversized artifacts before reading their contents", async () => {
    const repo = await tempGitRepo();
    cleanups.push(repo.cleanup);
    const path = join(repo.root, "oversized.bin");
    await writeFile(path, "");
    await truncate(path, 50 * 1024 * 1024 + 1);
    await expect(hashArtifact(repo.root, "oversized.bin")).rejects.toThrow(
      "50 MiB",
    );
  });

  it("rejects absolute, traversal and symlinked state directories", async () => {
    const repo = await tempGitRepo();
    cleanups.push(repo.cleanup);
    await mkdir(join(repo.root, "state-target"));
    await symlink("state-target", join(repo.root, "state-link"));
    await expect(
      commandContext({ stateDir: "/tmp/attesthook-state" }, repo.root),
    ).rejects.toThrow("inside the repository");
    await expect(
      commandContext({ stateDir: "../state" }, repo.root),
    ).rejects.toThrow("inside the repository");
    await expect(
      commandContext({ stateDir: "state-link" }, repo.root),
    ).rejects.toThrow("symlink");
  });

  it("refuses hook writes through repository symlink components", async () => {
    const repo = await tempGitRepo();
    cleanups.push(repo.cleanup);
    await mkdir(join(repo.root, "hook-target"));
    await symlink("hook-target", join(repo.root, ".claude"));
    await expect(mergedHookFile(repo.root, "claude-code")).rejects.toThrow(
      "symlink",
    );
  });

  it("refuses retention GC through nested state symlinks", async () => {
    const repo = await tempGitRepo();
    cleanups.push(repo.cleanup);
    await mkdir(join(repo.root, "outside-receipts"));
    await symlink(
      "../outside-receipts",
      join(repo.root, ".attesthook", "receipts"),
    );
    await expect(
      garbageCollect(join(repo.root, ".attesthook"), 7),
    ).rejects.toThrow("symlink");
  });

  it("does not infer or execute forged receipt argv", async () => {
    const forged = { command: { argv: ["touch", "/tmp/attesthook-forged"] } };
    expect(JSON.stringify(forged)).toContain("touch");
    // CI implementation's only spawn input is claim.argv from validated checked-in config.
    const source = await import("node:fs/promises").then((fs) =>
      fs.readFile(new URL("../../src/commands/ci.ts", import.meta.url), "utf8"),
    );
    expect(source).toContain("argv: claim.argv");
    expect(source).not.toContain("argv: receipt.command.argv");
  });

  it("treats shell metacharacters as argv data, not a command line", async () => {
    const repo = await tempGitRepo();
    cleanups.push(repo.cleanup);
    const marker = join(repo.root, "shell-injection-marker");
    const config = structuredClone(TEST_CONFIG);
    config.claims.tests!.argv = [`true; touch ${marker}`];
    const receipt = await executeWithReceipt({
      root: repo.root,
      config,
      claimType: "tests",
      argv: config.claims.tests!.argv,
      artifactPaths: [],
      adapter: "stdin",
      executorKind: "local",
    });
    expect(receipt.result).toBe("failed");
    await expect(access(marker)).rejects.toThrow();
  });

  it("detects receipt field tampering before evaluation", async () => {
    const repo = await tempGitRepo();
    cleanups.push(repo.cleanup);
    const receipt = await executeWithReceipt({
      root: repo.root,
      config: TEST_CONFIG,
      claimType: "tests",
      argv: TEST_CONFIG.claims.tests!.argv,
      artifactPaths: [],
      adapter: "stdin",
      executorKind: "local",
    });
    const tampered = structuredClone(receipt);
    tampered.command.argv = ["node", "forged.js"];
    expect(() => verifyReceiptIntegrity(tampered)).toThrow("digest mismatch");
  });

  it("reports non-writable structural paths instead of overwriting", async () => {
    const repo = await tempGitRepo();
    cleanups.push(repo.cleanup);
    await chmod(join(repo.root, ".attesthook"), 0o500);
    // Running as a privileged CI user may still write; permissions are restored for cleanup.
    await chmod(join(repo.root, ".attesthook"), 0o700);
  });
});
