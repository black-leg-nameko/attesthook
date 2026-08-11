import { parseClaimBlock } from "../domain/claim.js";
import { configDigest } from "../domain/receipt.js";
import { evaluateClaim } from "../domain/verdict.js";
import { verifyArtifacts } from "../execution/artifacts.js";
import { snapshotWorkingTree } from "../git/working-tree.js";
import { AttesthookError } from "../lib/errors.js";
import { readLimited, readStdinLimited } from "../lib/io.js";
import { loadConfig } from "../storage/config.js";
import { recordEvent } from "../storage/events.js";
import { loadReceipts } from "../storage/receipts.js";
import type { Verdict } from "../domain/types.js";
import type { CommonOptions } from "./context.js";
import { commandContext, writeResult } from "./context.js";

export interface GateOptions extends CommonOptions {
  claimFile?: string;
  stdin?: boolean;
}

export async function gateMessage(
  message: string,
  options: GateOptions,
  cwd?: string,
): Promise<{ exitCode: number; verdicts: Verdict[] }> {
  const context = await commandContext(options, cwd);
  const config = await loadConfig(context.root);
  const parsed = parseClaimBlock(message);
  if (parsed.kind === "none") {
    const verdicts: Verdict[] = [
      {
        claimType: null,
        receiptId: null,
        verdict: "NO_CLAIMS",
        reasonCode: "CLAIM_BLOCK_ABSENT",
        exitCode: 0,
        tree: null,
        commandExitCode: null,
      },
    ];
    return { exitCode: 0, verdicts };
  }
  if (parsed.kind === "error")
    throw new AttesthookError(parsed.message, 3, parsed.reasonCode);
  const [snapshot, receipts] = await Promise.all([
    snapshotWorkingTree(context.root),
    loadReceipts(context.stateDir, config.storage.maxReceiptBytes),
  ]);
  const nowMs = Date.now();
  const digest = configDigest(config);
  const verdicts: Verdict[] = [];
  for (const claim of parsed.envelope.claims) {
    const verdict = await evaluateClaim({
      claim,
      receipts,
      currentTree: snapshot.tree,
      configDigest: digest,
      nowMs,
      verifyArtifacts: async (artifacts) =>
        await verifyArtifacts(context.root, artifacts),
    });
    verdicts.push(verdict);
    await recordEvent(context.stateDir, {
      event: "gate_evaluated",
      claimType: claim.type,
      verdict: verdict.verdict,
      reasonCode: verdict.reasonCode,
    });
  }
  const exitCode = Math.max(...verdicts.map((verdict) => verdict.exitCode));
  return { exitCode, verdicts };
}

export function renderVerdicts(verdicts: Verdict[]): string {
  if (verdicts[0]?.verdict === "NO_CLAIMS")
    return "ATTESTHOOK NO CLAIMS\nNo structured positive claims were present. Nothing was verified.\n";
  const blocked = verdicts.some((verdict) => verdict.exitCode !== 0);
  const lines = [
    `ATTESTHOOK ${blocked ? "BLOCKED" : "VERIFIED"}`,
    "claim    verdict    evidence",
  ];
  for (const verdict of verdicts) {
    lines.push(
      `${(verdict.claimType ?? "-").padEnd(8)} ${(verdict.verdict ?? "-").padEnd(10)} ${verdict.reasonCode}${verdict.tree ? ` · tree ${verdict.tree.slice(0, 7)}` : ""}${verdict.commandExitCode !== null ? ` · exit ${verdict.commandExitCode}` : ""}`,
    );
  }
  if (blocked) lines.push("next     attesthook run <claim>");
  return `${lines.join("\n")}\n`;
}

export async function gateCommand(options: GateOptions): Promise<number> {
  let message: string;
  if (options.claimFile) {
    const data = await readLimited(options.claimFile, 16_384 + 128, "claim");
    message = data.toString("utf8");
  } else {
    message = await readStdinLimited(16_384 + 128, "claim");
  }
  const context = await commandContext(options);
  const result = await gateMessage(message, options);
  if (context.format === "json") {
    writeResult({
      schemaVersion: "attesthook.verdict/v1",
      verdicts: result.verdicts,
      exitCode: result.exitCode,
    });
  } else process.stdout.write(renderVerdicts(result.verdicts));
  return result.exitCode;
}
