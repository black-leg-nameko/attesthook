import type { ClaimType } from "../domain/types.js";
import { executeWithReceipt } from "../execution/runner.js";
import { loadConfig } from "../storage/config.js";
import { recordEvent, durationBucket } from "../storage/events.js";
import { garbageCollect } from "../storage/gc.js";
import { receiptFileName, saveReceipt } from "../storage/receipts.js";
import type { CommonOptions } from "./context.js";
import { commandContext, writeResult } from "./context.js";

export async function runCommand(
  claimType: ClaimType,
  overrideArgv: string[],
  options: CommonOptions & { artifact?: string[] },
): Promise<number> {
  const context = await commandContext(options);
  const config = await loadConfig(context.root);
  await garbageCollect(context.stateDir, config.storage.retentionDays);
  const claim = config.claims[claimType];
  if (!claim) throw new Error(`Claim ${claimType} is not configured`);
  const argv = overrideArgv.length > 0 ? overrideArgv : claim.argv;
  const receipt = await executeWithReceipt({
    root: context.root,
    config,
    claimType,
    argv,
    artifactPaths: [...(claim.artifacts ?? []), ...(options.artifact ?? [])],
    adapter: "unknown",
    executorKind:
      process.env.GITHUB_ACTIONS === "true" ? "github-actions" : "local",
    stdout: context.format === "json" ? process.stderr : process.stdout,
    stderr: process.stderr,
  });
  const path = await saveReceipt(
    context.stateDir,
    receipt,
    config.storage.maxReceiptBytes,
  );
  await recordEvent(context.stateDir, {
    event: "receipt_created",
    claimType,
    result: receipt.result,
    durationBucket: durationBucket(receipt.execution.durationMs),
  });
  if (context.format === "json") {
    writeResult({
      schemaVersion: "attesthook.run-result/v1",
      receipt,
      storedAt: path.startsWith(`${context.root}/`)
        ? path.replace(`${context.root}/`, "")
        : receiptFileName(receipt),
    });
  } else {
    process.stdout.write(
      `\nATTESTHOOK ${receipt.result === "passed" ? "RECORDED" : "FAILED"}\n${claimType}  ${receipt.result.toUpperCase()}  exit ${receipt.execution.exitCode ?? receipt.execution.signal ?? "unknown"}\nreceipt ${receipt.receiptId}\ntree    ${receipt.git.endTree.slice(0, 12)}\n`,
    );
  }
  if (receipt.execution.signal === "SIGINT") return 130;
  return receipt.result === "passed" ? 0 : 1;
}
