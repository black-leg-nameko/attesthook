import { afterEach, describe, expect, it } from "vitest";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { atomicWrite } from "../../src/storage/atomic-write.js";
import { tempGitRepo, TEST_CONFIG } from "../helpers.js";

const cleanups: Array<() => Promise<void>> = [];
const tsxImport = createRequire(import.meta.url).resolve("tsx");
afterEach(async () => {
  while (cleanups.length) await cleanups.pop()!();
});

async function cli(
  cwd: string,
  args: string[],
  stdin = "",
): Promise<{ code: number; stdout: string; stderr: string }> {
  return await new Promise((resolveResult, reject) => {
    const child = spawn(
      process.execPath,
      ["--import", tsxImport, resolve("src/cli.ts"), ...args],
      {
        cwd,
        env: { ...process.env, NO_COLOR: "1", ATTESTHOOK_METRICS: "0" },
        shell: false,
        stdio: ["pipe", "pipe", "pipe"],
      },
    );
    const stdout: Buffer[] = [];
    const stderr: Buffer[] = [];
    child.stdout.on("data", (chunk: Buffer) => stdout.push(chunk));
    child.stderr.on("data", (chunk: Buffer) => stderr.push(chunk));
    child.once("error", reject);
    child.once("close", (code) =>
      resolveResult({
        code: code ?? 1,
        stdout: Buffer.concat(stdout).toString("utf8"),
        stderr: Buffer.concat(stderr).toString("utf8"),
      }),
    );
    child.stdin.end(stdin);
  });
}

describe("CLI core experience", () => {
  it("runs tests, emits strict JSON, and verifies a structured claim", async () => {
    const repo = await tempGitRepo();
    cleanups.push(repo.cleanup);
    const run = await cli(repo.root, ["--format", "json", "run", "tests"]);
    expect(run.code).toBe(0);
    const runJson = JSON.parse(run.stdout) as {
      receipt: { receiptId: string };
    };
    const message = `ATTESTHOOK_CLAIM_BEGIN\n${JSON.stringify({ schemaVersion: "attesthook.claim/v1", claims: [{ type: "tests", result: "passed", receiptId: runJson.receipt.receiptId }] })}\nATTESTHOOK_CLAIM_END`;
    const outputs = [];
    for (let index = 0; index < 10; index++)
      outputs.push(
        (await cli(repo.root, ["--format", "json", "gate", "--stdin"], message))
          .stdout,
      );
    expect(new Set(outputs).size).toBe(1);
    expect(JSON.parse(outputs[0]!).verdicts[0].verdict).toBe("VERIFIED");
  }, 15_000);

  it("returns STALE after a tracked edit and MISSING without a receipt", async () => {
    const repo = await tempGitRepo();
    cleanups.push(repo.cleanup);
    const run = await cli(repo.root, ["--format", "json", "run", "tests"]);
    const receiptId = JSON.parse(run.stdout).receipt.receiptId as string;
    await atomicWrite(join(repo.root, "tracked.txt"), "edited\n");
    const staleMessage = `ATTESTHOOK_CLAIM_BEGIN\n${JSON.stringify({ schemaVersion: "attesthook.claim/v1", claims: [{ type: "tests", result: "passed", receiptId }] })}\nATTESTHOOK_CLAIM_END`;
    const stale = await cli(
      repo.root,
      ["--format", "json", "gate", "--stdin"],
      staleMessage,
    );
    expect(stale.code).toBe(2);
    expect(JSON.parse(stale.stdout).verdicts[0].verdict).toBe("STALE");
    const missingMessage = `ATTESTHOOK_CLAIM_BEGIN\n${JSON.stringify({ schemaVersion: "attesthook.claim/v1", claims: [{ type: "build", result: "passed", receiptId: "01K2ABCDEF0123456789XYZ123" }] })}\nATTESTHOOK_CLAIM_END`;
    const missing = await cli(
      repo.root,
      ["--format", "json", "gate", "--stdin"],
      missingMessage,
    );
    expect(missing.code).toBe(2);
    expect(JSON.parse(missing.stdout).verdicts[0].verdict).toBe("MISSING");
  });

  it("never lets an argv override satisfy the checked-in claim policy", async () => {
    const config = structuredClone(TEST_CONFIG);
    config.claims.tests!.argv = ["node", "-e", "process.exit(9)"];
    const repo = await tempGitRepo(config);
    cleanups.push(repo.cleanup);
    const run = await cli(repo.root, [
      "--format",
      "json",
      "run",
      "tests",
      "--",
      "node",
      "-e",
      "process.exit(0)",
    ]);
    expect(run.code).toBe(0);
    const receiptId = JSON.parse(run.stdout).receipt.receiptId as string;
    const message = `ATTESTHOOK_CLAIM_BEGIN\n${JSON.stringify({ schemaVersion: "attesthook.claim/v1", claims: [{ type: "tests", result: "passed", receiptId }] })}\nATTESTHOOK_CLAIM_END`;
    const gated = await cli(
      repo.root,
      ["--format", "json", "gate", "--stdin"],
      message,
    );
    expect(gated.code).toBe(2);
    expect(JSON.parse(gated.stdout).verdicts[0]).toMatchObject({
      verdict: "STALE",
      reasonCode: "CONFIG_CHANGED",
    });
  });

  it("demo finishes successfully without changing the caller repository", async () => {
    const repo = await tempGitRepo();
    cleanups.push(repo.cleanup);
    const before = await import("../../src/git/working-tree.js").then(
      ({ snapshotWorkingTree }) => snapshotWorkingTree(repo.root),
    );
    const result = await cli(repo.root, ["--format", "json", "demo"]);
    const after = await import("../../src/git/working-tree.js").then(
      ({ snapshotWorkingTree }) => snapshotWorkingTree(repo.root),
    );
    expect(result.code).toBe(0);
    expect(JSON.parse(result.stdout).verdict.verdict).toBe("FAILED");
    expect(after.tree).toBe(before.tree);
  });
});
