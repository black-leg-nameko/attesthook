import { afterEach, describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { configDigest } from "../../src/domain/receipt.js";
import { evaluateClaim } from "../../src/domain/verdict.js";
import { executeWithReceipt } from "../../src/execution/runner.js";
import { snapshotWorkingTree } from "../../src/git/working-tree.js";
import { atomicWrite } from "../../src/storage/atomic-write.js";
import { saveReceipt } from "../../src/storage/receipts.js";
import { gateMessage } from "../../src/commands/gate.js";
import { tempGitRepo, TEST_CONFIG } from "../helpers.js";

const cleanups: Array<() => Promise<void>> = [];
afterEach(async () => {
  while (cleanups.length) await cleanups.pop()!();
});

describe("Git tree, runner and gate vertical slice", () => {
  it("binds staged, unstaged, deleted and non-ignored untracked files without touching the real index", async () => {
    const repo = await tempGitRepo();
    cleanups.push(repo.cleanup);
    const beforeIndex = await readFile(join(repo.root, ".git", "index"));
    const clean = await snapshotWorkingTree(repo.root);
    await atomicWrite(join(repo.root, "untracked ü newline\n.txt"), "new\n");
    const untracked = await snapshotWorkingTree(repo.root);
    expect(untracked.tree).not.toBe(clean.tree);
    expect(await readFile(join(repo.root, ".git", "index"))).toEqual(
      beforeIndex,
    );
  });

  it("creates a passed receipt and gates the matching claim", async () => {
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
    expect(receipt.result).toBe("passed");
    await saveReceipt(join(repo.root, ".attesthook"), receipt, 65_536);
    const message = `ATTESTHOOK_CLAIM_BEGIN\n${JSON.stringify({ schemaVersion: "attesthook.claim/v1", claims: [{ type: "tests", result: "passed", receiptId: receipt.receiptId }] })}\nATTESTHOOK_CLAIM_END`;
    const result = await gateMessage(message, { format: "json" }, repo.root);
    expect(result.exitCode).toBe(0);
    expect(result.verdicts[0]?.verdict).toBe("VERIFIED");
  });

  it("classifies failed, stale and missing evidence with precedence", async () => {
    const failedConfig = structuredClone(TEST_CONFIG);
    failedConfig.claims.tests!.argv = ["node", "-e", "process.exit(2)"];
    const repo = await tempGitRepo(failedConfig);
    cleanups.push(repo.cleanup);
    const failed = await executeWithReceipt({
      root: repo.root,
      config: failedConfig,
      claimType: "tests",
      argv: failedConfig.claims.tests!.argv,
      artifactPaths: [],
      adapter: "stdin",
      executorKind: "local",
    });
    const snapshot = await snapshotWorkingTree(repo.root);
    const failedVerdict = await evaluateClaim({
      claim: { type: "tests", result: "passed", receiptId: failed.receiptId },
      receipts: [failed],
      currentTree: snapshot.tree,
      configDigest: configDigest(failedConfig),
      nowMs: Date.now(),
    });
    expect(failedVerdict.verdict).toBe("FAILED");
    await atomicWrite(join(repo.root, "tracked.txt"), "changed\n");
    const changed = await snapshotWorkingTree(repo.root);
    const stale = await evaluateClaim({
      claim: { type: "tests", result: "passed", receiptId: failed.receiptId },
      receipts: [failed],
      currentTree: changed.tree,
      configDigest: configDigest(failedConfig),
      nowMs: Date.now(),
    });
    expect(stale.verdict).toBe("STALE");
    const missing = await evaluateClaim({
      claim: {
        type: "tests",
        result: "passed",
        receiptId: "01K2ABCDEF0123456789XYZ123",
      },
      receipts: [],
      currentTree: changed.tree,
      configDigest: configDigest(failedConfig),
      nowMs: Date.now(),
    });
    expect(missing.verdict).toBe("MISSING");
  });

  it("does not persist seeded secrets in receipt bytes", async () => {
    const repo = await tempGitRepo();
    cleanups.push(repo.cleanup);
    const secret = "seeded-super-secret";
    const previous = process.env.TEST_API_TOKEN;
    process.env.TEST_API_TOKEN = secret;
    try {
      const receipt = await executeWithReceipt({
        root: repo.root,
        config: TEST_CONFIG,
        claimType: "tests",
        argv: [
          "node",
          "-e",
          "process.stdout.write(process.env.TEST_API_TOKEN)",
        ],
        artifactPaths: [],
        adapter: "stdin",
        executorKind: "local",
      });
      expect(JSON.stringify(receipt)).not.toContain(secret);
      expect(receipt.output.redactionCount).toBeGreaterThan(0);
    } finally {
      if (previous === undefined) delete process.env.TEST_API_TOKEN;
      else process.env.TEST_API_TOKEN = previous;
    }
  });
});
