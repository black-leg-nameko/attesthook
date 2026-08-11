import type { ClaimType, Verdict } from "../domain/types.js";
import { configDigest } from "../domain/receipt.js";
import { evaluateClaim } from "../domain/verdict.js";
import { verifyArtifacts } from "../execution/artifacts.js";
import { executeWithReceipt } from "../execution/runner.js";
import { snapshotWorkingTree } from "../git/working-tree.js";
import { AttesthookError } from "../lib/errors.js";
import { loadConfig } from "../storage/config.js";
import { recordEvent } from "../storage/events.js";
import { loadReceipts, saveReceipt } from "../storage/receipts.js";
import type { CommonOptions } from "./context.js";
import { commandContext, writeResult } from "./context.js";
import { renderVerdicts } from "./gate.js";

export async function ciCommand(
  claims: ClaimType[],
  options: CommonOptions,
): Promise<number> {
  const context = await commandContext(options);
  const config = await loadConfig(context.root);
  const unique = [...new Set(claims)];
  if (unique.length === 0)
    throw new AttesthookError(
      "CI requires at least one --claim",
      3,
      "CI_CLAIMS_EMPTY",
    );
  const created = [];
  for (const type of unique) {
    const claim = config.claims[type];
    if (!claim)
      throw new AttesthookError(
        `CI claim ${type} is not configured`,
        3,
        "CLAIM_NOT_CONFIGURED",
      );
    // Security boundary: argv comes only from checked-in config, never from a receipt or CLI override.
    const receipt = await executeWithReceipt({
      root: context.root,
      config,
      claimType: type,
      argv: claim.argv,
      artifactPaths: claim.artifacts ?? [],
      adapter: "unknown",
      executorKind: "github-actions",
      stdout: context.format === "json" ? process.stderr : process.stdout,
      stderr: process.stderr,
    });
    await saveReceipt(
      context.stateDir,
      receipt,
      config.storage.maxReceiptBytes,
    );
    created.push(receipt);
  }
  const allReceipts = await loadReceipts(
    context.stateDir,
    config.storage.maxReceiptBytes,
  );
  const snapshot = await snapshotWorkingTree(context.root);
  const verdicts: Verdict[] = [];
  for (const receipt of created) {
    const verdict = await evaluateClaim({
      claim: {
        type: receipt.claimType,
        result: "passed",
        receiptId: receipt.receiptId,
      },
      receipts: allReceipts,
      currentTree: snapshot.tree,
      configDigest: configDigest(config),
      nowMs: Date.now(),
      verifyArtifacts: async (artifacts) =>
        await verifyArtifacts(context.root, artifacts),
    });
    verdicts.push(verdict);
    await recordEvent(context.stateDir, {
      event: "ci_verified",
      claimType: receipt.claimType,
      verdict: verdict.verdict,
    });
  }
  const exitCode = Math.max(...verdicts.map((verdict) => verdict.exitCode));
  if (process.env.GITHUB_STEP_SUMMARY) {
    const { appendFile } = await import("node:fs/promises");
    await appendFile(
      process.env.GITHUB_STEP_SUMMARY,
      `## attesthook evidence\n\n| Claim | Verdict | Reason |\n|---|---|---|\n${verdicts.map((v) => `| ${v.claimType} | ${v.verdict} | ${v.reasonCode} |`).join("\n")}\n`,
    );
  }
  if (context.format === "json")
    writeResult({ schemaVersion: "attesthook.verdict/v1", verdicts, exitCode });
  else process.stdout.write(renderVerdicts(verdicts));
  return exitCode;
}
