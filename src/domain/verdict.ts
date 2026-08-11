import { verifyReceiptIntegrity } from "./receipt.js";
import type {
  ArtifactReceipt,
  Claim,
  Config,
  Receipt,
  Verdict,
} from "./types.js";

interface EvaluateInput {
  claim: Claim;
  receipts: unknown[];
  currentTree: string;
  configDigest: string;
  nowMs: number;
  verifyArtifacts?: (
    artifacts: ArtifactReceipt[],
  ) => boolean | Promise<boolean>;
}

function base(
  claim: Claim,
  verdict: Verdict["verdict"],
  reasonCode: string,
  exitCode: 0 | 1 | 2 | 3,
): Verdict {
  return {
    claimType: claim.type,
    receiptId: claim.receiptId ?? null,
    verdict,
    reasonCode,
    exitCode,
    tree: null,
    commandExitCode: null,
  };
}

export async function evaluateClaim(input: EvaluateInput): Promise<Verdict> {
  if (input.claim.result !== "passed")
    return base(input.claim, "NO_CLAIMS", "CLAIM_NOT_POSITIVE", 0);
  const valid: Receipt[] = [];
  for (const candidate of input.receipts) {
    try {
      valid.push(verifyReceiptIntegrity(candidate));
    } catch {
      const id = (candidate as { receiptId?: unknown })?.receiptId;
      if (id === input.claim.receiptId)
        return base(input.claim, "ERROR", "RECEIPT_INVALID", 3);
    }
  }
  const matching = valid
    .filter(
      (receipt) =>
        receipt.claimType === input.claim.type &&
        receipt.receiptId === input.claim.receiptId,
    )
    .sort(
      (a, b) =>
        b.execution.finishedAt.localeCompare(a.execution.finishedAt) ||
        b.receiptId.localeCompare(a.receiptId),
    );
  if (matching.length === 0)
    return base(input.claim, "MISSING", "RECEIPT_MISSING", 2);
  if (matching.length > 1)
    return base(input.claim, "ERROR", "DUPLICATE_RECEIPT_ID", 3);
  const receipt = matching[0]!;
  const verdict = base(input.claim, "VERIFIED", "EVIDENCE_STABLE", 0);
  verdict.tree = receipt.git.endTree;
  verdict.commandExitCode = receipt.execution.exitCode;
  if (receipt.policy.configDigest !== input.configDigest)
    return {
      ...verdict,
      verdict: "STALE",
      reasonCode: "CONFIG_CHANGED",
      exitCode: 2,
    };
  if (
    receipt.git.startTree !== input.currentTree ||
    receipt.git.endTree !== input.currentTree ||
    receipt.git.changedDuringRun
  ) {
    return {
      ...verdict,
      verdict: "STALE",
      reasonCode: "TREE_CHANGED",
      exitCode: 2,
    };
  }
  if (receipt.result !== "passed")
    return {
      ...verdict,
      verdict: "FAILED",
      reasonCode: "COMMAND_FAILED",
      exitCode: 1,
    };
  const finishedAt = Date.parse(receipt.execution.finishedAt);
  if (!Number.isFinite(finishedAt))
    return {
      ...verdict,
      verdict: "ERROR",
      reasonCode: "CLOCK_INVALID",
      exitCode: 3,
    };
  if (finishedAt > input.nowMs + 5_000)
    return {
      ...verdict,
      verdict: "ERROR",
      reasonCode: "CLOCK_FUTURE",
      exitCode: 3,
    };
  if (input.nowMs > finishedAt + receipt.policy.maxAgeSeconds * 1_000) {
    return {
      ...verdict,
      verdict: "STALE",
      reasonCode: "RECEIPT_EXPIRED",
      exitCode: 2,
    };
  }
  if (
    input.verifyArtifacts &&
    !(await input.verifyArtifacts(receipt.artifacts))
  ) {
    return {
      ...verdict,
      verdict: "STALE",
      reasonCode: "ARTIFACT_CHANGED",
      exitCode: 2,
    };
  }
  return verdict;
}

export function requiredClaimTypes(config: Config): Array<"tests" | "build"> {
  return (["tests", "build"] as const).filter(
    (type) => config.claims[type] !== undefined,
  );
}
