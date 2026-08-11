export type ClaimType = "tests" | "build";
export type Adapter = "claude-code" | "codex" | "stdin" | "unknown";

export interface ClaimConfig {
  argv: string[];
  maxAgeSeconds: number;
  timeoutSeconds: number;
  artifacts?: string[];
}

export interface Config {
  $schema: "https://attesthook.dev/schemas/config-v1.json";
  schemaVersion: "attesthook.config/v1";
  claims: Partial<Record<ClaimType, ClaimConfig>>;
  policy: { mode: "claims-only"; maxStopRetries: number };
  storage: {
    retentionDays: number;
    maxReceiptBytes: number;
    previewBytes: number;
  };
}

export interface Claim {
  type: ClaimType;
  result: "passed" | "failed" | "not-run";
  receiptId?: string;
}

export interface ClaimEnvelope {
  schemaVersion: "attesthook.claim/v1";
  claims: Claim[];
}

export interface ArtifactReceipt {
  path: string;
  kind: "file" | "directory";
  sha256: string;
  sizeBytes: number;
}

export interface Receipt {
  $schema: "https://attesthook.dev/schemas/receipt-v1.json";
  schemaVersion: "attesthook.receipt/v1";
  receiptId: string;
  claimType: ClaimType;
  result: "passed" | "failed";
  command: { argv: string[]; cwd: string; timeoutMs: number };
  execution: {
    startedAt: string;
    finishedAt: string;
    durationMs: number;
    exitCode: number | null;
    signal: string | null;
    timedOut: boolean;
    executor: { kind: "local" | "github-actions"; adapter: Adapter };
  };
  git: {
    objectFormat: "sha1" | "sha256";
    headCommit: string | null;
    startTree: string;
    endTree: string;
    changedDuringRun: boolean;
  };
  artifacts: ArtifactReceipt[];
  output: {
    digestAlgorithm: "sha256";
    redactedDigest: string;
    preview: string;
    rawBytes: number;
    storedBytes: number;
    truncated: boolean;
    redactionCount: number;
  };
  policy: { maxAgeSeconds: number; configDigest: string };
  integrity: { canonicalization: "RFC8785"; receiptDigest: string };
}

export type VerdictName =
  "VERIFIED" | "FAILED" | "STALE" | "MISSING" | "ERROR" | "NO_CLAIMS";

export interface Verdict {
  claimType: ClaimType | null;
  receiptId: string | null;
  verdict: VerdictName;
  reasonCode: string;
  exitCode: 0 | 1 | 2 | 3;
  tree: string | null;
  commandExitCode: number | null;
}
