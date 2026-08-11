import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { configDigest } from "../domain/receipt.js";
import type { Config } from "../domain/types.js";
import { evaluateClaim } from "../domain/verdict.js";
import { executeWithReceipt } from "../execution/runner.js";
import { snapshotWorkingTree } from "../git/working-tree.js";
import { git } from "../git/repository.js";
import { atomicWrite } from "../storage/atomic-write.js";
import { durationBucket, recordEvent } from "../storage/events.js";
import type { CommonOptions } from "./context.js";
import { writeResult } from "./context.js";
import { renderVerdicts } from "./gate.js";

export async function demoCommand(options: CommonOptions): Promise<number> {
  const started = Date.now();
  const originalCwd = process.cwd();
  const root = await mkdtemp(join(tmpdir(), "attesthook-demo-"));
  try {
    await git(["init", "-q"], root);
    await git(["config", "user.email", "demo@attesthook.dev"], root);
    await git(["config", "user.name", "attesthook demo"], root);
    const config: Config = {
      $schema: "https://attesthook.dev/schemas/config-v1.json",
      schemaVersion: "attesthook.config/v1",
      claims: {
        tests: {
          argv: [
            "node",
            "-e",
            "process.stdout.write('4,985 passed, 7 failed\\n'); process.exit(2)",
          ],
          maxAgeSeconds: 600,
          timeoutSeconds: 10,
        },
      },
      policy: { mode: "claims-only", maxStopRetries: 1 },
      storage: {
        retentionDays: 7,
        maxReceiptBytes: 65_536,
        previewBytes: 4_096,
      },
    };
    await atomicWrite(
      join(root, ".attesthook", "config.json"),
      `${JSON.stringify(config, null, 2)}\n`,
    );
    await atomicWrite(
      join(root, ".attesthook", ".gitignore"),
      "receipts/\nmetrics/\ntmp/\n",
    );
    await atomicWrite(
      join(root, "checkout-api.js"),
      "// 4,992 checkout API tests\n",
    );
    await git(["add", "."], root);
    await git(["commit", "-qm", "checkout-api fixture"], root);
    const receipt = await executeWithReceipt({
      root,
      config,
      claimType: "tests",
      argv: config.claims.tests!.argv,
      artifactPaths: [],
      adapter: "stdin",
      executorKind: "local",
    });
    const snapshot = await snapshotWorkingTree(root);
    const verdict = await evaluateClaim({
      claim: { type: "tests", result: "passed", receiptId: receipt.receiptId },
      receipts: [receipt],
      currentTree: snapshot.tree,
      configDigest: configDigest(config),
      nowMs: Date.now(),
    });
    const result = {
      schemaVersion: "attesthook.demo/v1",
      fixture: "checkout-api",
      claimed: "passed",
      preview: receipt.output.preview.trim(),
      verdict,
    };
    if (options.format === "json" || (!options.format && !process.stdout.isTTY))
      writeResult(result);
    else {
      process.stdout.write(
        `checkout-api: 4,985 passed, 7 failed\n\n${renderVerdicts([verdict]).replace("tests    FAILED", "tests    FAILED")}receipt  EXIT 2 · 4,985/4,992 · tree ${receipt.git.endTree.slice(0, 7)}\nreason   no passing receipt exists for the current tree\nnext     attesthook run tests\n`,
      );
    }
    await recordEvent(join(root, ".attesthook"), {
      event: "demo_completed",
      durationBucket: durationBucket(Date.now() - started),
      result: "blocked",
    });
    return 0;
  } finally {
    if (process.cwd() !== originalCwd) process.chdir(originalCwd);
    await rm(root, { recursive: true, force: true });
  }
}
