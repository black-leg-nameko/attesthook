import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import type { Writable } from "node:stream";
import {
  configDigest as digestConfig,
  sealReceipt,
} from "../domain/receipt.js";
import type {
  Adapter,
  ArtifactReceipt,
  ClaimType,
  Config,
  Receipt,
} from "../domain/types.js";
import { validateConfig } from "../domain/schemas.js";
import { snapshotWorkingTree } from "../git/working-tree.js";
import { AttesthookError } from "../lib/errors.js";
import { hashArtifacts } from "./artifacts.js";
import { redactOutput } from "./redactor.js";

const ENCODING = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export function createId(now = Date.now()): string {
  let time = now;
  let prefix = "";
  for (let index = 0; index < 10; index++) {
    prefix = ENCODING[time % 32]! + prefix;
    time = Math.floor(time / 32);
  }
  const random = randomBytes(16);
  let suffix = "";
  for (let index = 0; index < 16; index++)
    suffix += ENCODING[random[index]! % 32];
  return prefix + suffix;
}

export interface RunOptions {
  root: string;
  config: Config;
  claimType: ClaimType;
  argv: string[];
  artifactPaths: string[];
  adapter: Adapter;
  executorKind: "local" | "github-actions";
  stdout?: Writable;
  stderr?: Writable;
}

export async function executeWithReceipt(
  options: RunOptions,
): Promise<Receipt> {
  if (
    options.argv.length === 0 ||
    options.argv.some((arg) => arg.includes("\0"))
  ) {
    throw new AttesthookError(
      "Command argv must be a non-empty NUL-free array",
      3,
      "ARGV_INVALID",
    );
  }
  const claimConfig = options.config.claims[options.claimType];
  if (!claimConfig)
    throw new AttesthookError(
      `Claim ${options.claimType} is not configured`,
      3,
      "CLAIM_NOT_CONFIGURED",
    );
  const effectiveConfig = structuredClone(options.config);
  effectiveConfig.claims[options.claimType]!.argv = [...options.argv];
  validateConfig(effectiveConfig);
  const timeoutMs = claimConfig.timeoutSeconds * 1000;
  const start = await snapshotWorkingTree(options.root);
  const started = Date.now();
  const chunks: Buffer[] = [];
  let rawBytes = 0;
  let retainedBytes = 0;
  const RETAIN_LIMIT = 8 * 1024 * 1024;
  let timedOut = false;
  let interrupted = false;
  let childError: Error | null = null;
  const outcome = await new Promise<{
    exitCode: number | null;
    signal: NodeJS.Signals | null;
  }>((resolve) => {
    const child = spawn(options.argv[0]!, options.argv.slice(1), {
      cwd: options.root,
      env: process.env,
      shell: false,
      stdio: ["inherit", "pipe", "pipe"],
    });
    const capture = (chunk: Buffer, stream?: Writable): void => {
      stream?.write(chunk);
      rawBytes += chunk.byteLength;
      if (retainedBytes < RETAIN_LIMIT) {
        const retained = chunk.subarray(0, RETAIN_LIMIT - retainedBytes);
        chunks.push(retained);
        retainedBytes += retained.byteLength;
      }
    };
    child.stdout.on("data", (chunk: Buffer) => capture(chunk, options.stdout));
    child.stderr.on("data", (chunk: Buffer) => capture(chunk, options.stderr));
    child.once("error", (error) => {
      childError = error;
    });
    child.once("close", (exitCode, signal) => resolve({ exitCode, signal }));
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGTERM");
      setTimeout(() => child.kill("SIGKILL"), 1_000).unref();
    }, timeoutMs);
    timer.unref();
    child.once("close", () => clearTimeout(timer));
    const onInterrupt = (): void => {
      interrupted = true;
      child.kill("SIGINT");
    };
    process.once("SIGINT", onInterrupt);
    child.once("close", () => process.off("SIGINT", onInterrupt));
  });
  const finished = Date.now();
  const end = await snapshotWorkingTree(options.root);
  let artifacts: ArtifactReceipt[] = [];
  let artifactFailure = false;
  try {
    artifacts = await hashArtifacts(options.root, options.artifactPaths);
  } catch (error) {
    artifactFailure = true;
    chunks.push(
      Buffer.from(
        `\nattesthook artifact error: ${error instanceof Error ? error.message : String(error)}\n`,
      ),
    );
  }
  if (childError)
    chunks.push(
      Buffer.from(
        `\nattesthook spawn error: ${(childError as Error).message}\n`,
      ),
    );
  const output = redactOutput(
    Buffer.concat(chunks),
    options.config.storage.previewBytes,
  );
  output.rawBytes = rawBytes;
  output.truncated ||= rawBytes > retainedBytes;
  const passed =
    !childError &&
    !artifactFailure &&
    outcome.exitCode === 0 &&
    outcome.signal === null &&
    !timedOut &&
    !interrupted &&
    start.tree === end.tree;
  const receipt: Receipt = {
    $schema: "https://attesthook.dev/schemas/receipt-v1.json",
    schemaVersion: "attesthook.receipt/v1",
    receiptId: createId(finished),
    claimType: options.claimType,
    result: passed ? "passed" : "failed",
    command: { argv: options.argv, cwd: ".", timeoutMs },
    execution: {
      startedAt: new Date(started).toISOString(),
      finishedAt: new Date(finished).toISOString(),
      durationMs: Math.max(0, finished - started),
      exitCode: childError ? 127 : artifactFailure ? 125 : outcome.exitCode,
      signal: interrupted ? "SIGINT" : outcome.signal,
      timedOut,
      executor: { kind: options.executorKind, adapter: options.adapter },
    },
    git: {
      objectFormat: start.objectFormat,
      headCommit: start.headCommit,
      startTree: start.tree,
      endTree: end.tree,
      changedDuringRun: start.tree !== end.tree,
    },
    artifacts,
    output: {
      digestAlgorithm: "sha256",
      redactedDigest: output.digest,
      preview: output.preview,
      rawBytes: output.rawBytes,
      storedBytes: output.storedBytes,
      truncated: output.truncated,
      redactionCount: output.redactionCount,
    },
    policy: {
      maxAgeSeconds: claimConfig.maxAgeSeconds,
      // An argv override is useful for diagnostics but cannot satisfy the
      // checked-in claim policy: changing argv changes this digest.
      configDigest: digestConfig(effectiveConfig),
    },
    integrity: { canonicalization: "RFC8785", receiptDigest: "" },
  };
  return sealReceipt(receipt);
}
