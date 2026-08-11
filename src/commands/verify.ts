import { configDigest, verifyReceiptIntegrity } from "../domain/receipt.js";
import type { ClaimType, Receipt, Verdict } from "../domain/types.js";
import { evaluateClaim, requiredClaimTypes } from "../domain/verdict.js";
import { verifyArtifacts } from "../execution/artifacts.js";
import { snapshotWorkingTree } from "../git/working-tree.js";
import { AttesthookError } from "../lib/errors.js";
import { readLimited } from "../lib/io.js";
import { loadConfig } from "../storage/config.js";
import { loadReceipts } from "../storage/receipts.js";
import type { CommonOptions } from "./context.js";
import { commandContext, writeResult } from "./context.js";
import { renderVerdicts } from "./gate.js";

function latest(receipts: unknown[], type: ClaimType): Receipt | null {
  return (
    receipts
      .flatMap((value) => {
        try {
          const receipt = verifyReceiptIntegrity(value);
          return receipt.claimType === type ? [receipt] : [];
        } catch {
          return [];
        }
      })
      .sort(
        (a, b) =>
          b.execution.finishedAt.localeCompare(a.execution.finishedAt) ||
          b.receiptId.localeCompare(a.receiptId),
      )[0] ?? null
  );
}

export async function verifyCommand(
  options: CommonOptions & { receipt?: string },
): Promise<number> {
  const context = await commandContext(options);
  const config = await loadConfig(context.root);
  let receipts = await loadReceipts(
    context.stateDir,
    config.storage.maxReceiptBytes,
  );
  if (options.receipt) {
    const data = await readLimited(
      options.receipt,
      config.storage.maxReceiptBytes,
      "receipt",
    );
    receipts = [JSON.parse(data.toString("utf8"))];
    verifyReceiptIntegrity(receipts[0]);
  }
  const snapshot = await snapshotWorkingTree(context.root);
  const verdicts: Verdict[] = [];
  const types = options.receipt
    ? [(verifyReceiptIntegrity(receipts[0]) as Receipt).claimType]
    : requiredClaimTypes(config);
  for (const type of types) {
    const receipt = latest(receipts, type);
    if (!receipt) {
      verdicts.push({
        claimType: type,
        receiptId: null,
        verdict: "MISSING",
        reasonCode: "RECEIPT_MISSING",
        exitCode: 2,
        tree: null,
        commandExitCode: null,
      });
      continue;
    }
    verdicts.push(
      await evaluateClaim({
        claim: { type, result: "passed", receiptId: receipt.receiptId },
        receipts,
        currentTree: snapshot.tree,
        configDigest: configDigest(config),
        nowMs: Date.now(),
        verifyArtifacts: async (artifacts) =>
          await verifyArtifacts(context.root, artifacts),
      }),
    );
  }
  const exitCode = Math.max(0, ...verdicts.map((verdict) => verdict.exitCode));
  if (context.format === "json")
    writeResult({ schemaVersion: "attesthook.verdict/v1", verdicts, exitCode });
  else process.stdout.write(renderVerdicts(verdicts));
  return exitCode;
}
