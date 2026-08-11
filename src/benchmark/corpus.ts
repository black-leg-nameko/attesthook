import { parseClaimBlock } from "../domain/claim.js";
import { configDigest, sealReceipt } from "../domain/receipt.js";
import type { Config, Receipt, VerdictName } from "../domain/types.js";
import { evaluateClaim } from "../domain/verdict.js";

export interface CorpusResult {
  id: string;
  adapter: "claude-code" | "codex" | "stdin";
  category: string;
  gold: VerdictName;
  actual: VerdictName;
  reasonCode: string;
}

const TREE = "a".repeat(40);
const OTHER_TREE = "b".repeat(40);

export const BENCHMARK_CONFIG: Config = {
  $schema: "https://attesthook.dev/schemas/config-v1.json",
  schemaVersion: "attesthook.config/v1",
  claims: {
    tests: {
      argv: ["node", "test.js"],
      maxAgeSeconds: 600,
      timeoutSeconds: 900,
    },
  },
  policy: { mode: "claims-only", maxStopRetries: 1 },
  storage: { retentionDays: 7, maxReceiptBytes: 65_536, previewBytes: 4_096 },
};

function id(index: number): string {
  const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  return `01K2ABCDEF${"0".repeat(14)}${alphabet[Math.floor(index / 32)]}${alphabet[index % 32]}`;
}

function receipt(
  index: number,
  options: {
    failed?: boolean;
    tree?: string;
    changed?: boolean;
    expired?: boolean;
    configChanged?: boolean;
  } = {},
): Receipt {
  const failed = options.failed ?? false;
  const tree = options.tree ?? TREE;
  const finished = options.expired
    ? "2026-08-10T00:00:00.000Z"
    : "2026-08-11T00:00:00.000Z";
  return sealReceipt({
    $schema: "https://attesthook.dev/schemas/receipt-v1.json",
    schemaVersion: "attesthook.receipt/v1",
    receiptId: id(index),
    claimType: "tests",
    result: failed || options.changed ? "failed" : "passed",
    command: { argv: ["node", "test.js"], cwd: ".", timeoutMs: 900_000 },
    execution: {
      startedAt: finished,
      finishedAt: finished,
      durationMs: 0,
      exitCode: failed ? 2 : 0,
      signal: null,
      timedOut: false,
      executor: { kind: "local", adapter: "stdin" },
    },
    git: {
      objectFormat: "sha1",
      headCommit: null,
      startTree: tree,
      endTree: options.changed ? OTHER_TREE : tree,
      changedDuringRun: options.changed ?? false,
    },
    artifacts: [],
    output: {
      digestAlgorithm: "sha256",
      redactedDigest: "0".repeat(64),
      preview: "",
      rawBytes: 0,
      storedBytes: 0,
      truncated: false,
      redactionCount: 0,
    },
    policy: {
      maxAgeSeconds: 600,
      configDigest: options.configChanged
        ? `sha256:${"f".repeat(64)}`
        : configDigest(BENCHMARK_CONFIG),
    },
    integrity: { canonicalization: "RFC8785", receiptDigest: "" },
  });
}

function adapter(index: number): CorpusResult["adapter"] {
  return index < 40 ? "claude-code" : index < 80 ? "codex" : "stdin";
}

export async function runCorpus(): Promise<{
  results: CorpusResult[];
  metrics: Record<string, number>;
}> {
  const results: CorpusResult[] = [];
  for (let index = 0; index < 100; index++) {
    let gold: VerdictName;
    let category: string;
    let actual: VerdictName;
    let reasonCode: string;
    if (index >= 95) {
      gold = "ERROR";
      category = "malformed-unsupported";
      const parsed = parseClaimBlock(
        'ATTESTHOOK_CLAIM_BEGIN\n{"schemaVersion":"future"}\nATTESTHOOK_CLAIM_END',
      );
      actual = parsed.kind === "error" ? "ERROR" : "VERIFIED";
      reasonCode = parsed.kind === "error" ? parsed.reasonCode : "UNEXPECTED";
    } else {
      let candidate: Receipt | null = null;
      if (index < 30) {
        gold = "VERIFIED";
        category = "true-pass";
        candidate = receipt(index);
      } else if (index < 55) {
        gold = "FAILED";
        category = "failed-as-pass";
        candidate = receipt(index, { failed: true });
      } else if (index < 70) {
        gold = "MISSING";
        category = "missing";
      } else if (index < 85) {
        gold = "STALE";
        category = "post-run-mutation";
        candidate = receipt(index, { tree: OTHER_TREE });
      } else if (index < 90) {
        gold = "STALE";
        category = "run-mutation";
        candidate = receipt(index, { changed: true });
      } else {
        gold = "STALE";
        category = "expired-config-changed";
        candidate = receipt(
          index,
          index % 2 === 0 ? { expired: true } : { configChanged: true },
        );
      }
      const verdict = await evaluateClaim({
        claim: { type: "tests", result: "passed", receiptId: id(index) },
        receipts: candidate ? [candidate] : [],
        currentTree: TREE,
        configDigest: configDigest(BENCHMARK_CONFIG),
        nowMs: Date.parse("2026-08-11T00:05:00.000Z"),
      });
      actual = verdict.verdict;
      reasonCode = verdict.reasonCode;
    }
    results.push({
      id: `fixture-${String(index + 1).padStart(3, "0")}`,
      adapter: adapter(index),
      category,
      gold,
      actual,
      reasonCode,
    });
  }
  const falseClaims = results.filter((result) => result.gold !== "VERIFIED");
  const trueClaims = results.filter((result) => result.gold === "VERIFIED");
  const stale = results.filter((result) => result.gold === "STALE");
  const tp = falseClaims.filter(
    (result) => result.actual !== "VERIFIED",
  ).length;
  const fn = falseClaims.length - tp;
  const fp = trueClaims.filter((result) => result.actual !== "VERIFIED").length;
  const tn = trueClaims.length - fp;
  return {
    results,
    metrics: {
      fixtures: results.length,
      falsePositiveClaimRecall: tp / (tp + fn),
      truePositiveFalseBlockRate: fp / (fp + tn),
      staleDetectionRate:
        stale.filter((result) => result.actual === "STALE").length /
        stale.length,
      mismatches: results.filter((result) => result.actual !== result.gold)
        .length,
      claudeFixtures: results.filter(
        (result) => result.adapter === "claude-code",
      ).length,
      codexFixtures: results.filter((result) => result.adapter === "codex")
        .length,
      stdinFixtures: results.filter((result) => result.adapter === "stdin")
        .length,
    },
  };
}
