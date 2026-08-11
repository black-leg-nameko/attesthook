import {
  access,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawn } from "node:child_process";
import { git } from "../src/git/repository.js";
import { atomicWrite } from "../src/storage/atomic-write.js";
import { TEST_CONFIG } from "../test/helpers.js";

const projectRoot = resolve(".");
await access(join(projectRoot, "dist", "cli.js"));
await access(join(projectRoot, "action", "dist", "index.js"));
const root = await mkdtemp(join(tmpdir(), "attesthook-action-smoke-"));
const marker = join(root, "forged-command-ran");
try {
  await git(["init", "-q"], root);
  await git(["config", "user.email", "action@attesthook.dev"], root);
  await git(["config", "user.name", "attesthook action"], root);
  await atomicWrite(
    join(root, ".attesthook", "config.json"),
    `${JSON.stringify(TEST_CONFIG, null, 2)}\n`,
  );
  await atomicWrite(
    join(root, ".attesthook", ".gitignore"),
    "receipts/\nmetrics/\ntmp/\n",
  );
  await atomicWrite(join(root, "source.txt"), "action smoke\n");
  await atomicWrite(
    join(
      root,
      ".attesthook",
      "receipts",
      "v1",
      "forged",
      "forged-tests-01K2ABCDEF0123456789XYZ123.json",
    ),
    `${JSON.stringify({ receiptId: "01K2ABCDEF0123456789XYZ123", command: { argv: ["touch", marker] } })}\n`,
  );
  await git(["add", "."], root);
  await git(["commit", "-qm", "action fixture"], root);
  const summary = join(root, "summary.md");
  const output = join(root, "output.txt");
  const result = await new Promise<{
    code: number;
    stdout: string;
    stderr: string;
  }>((resolveResult, reject) => {
    const child = spawn(
      process.execPath,
      [join(projectRoot, "action", "dist", "index.js")],
      {
        cwd: projectRoot,
        env: {
          ...process.env,
          INPUT_CLAIMS: "tests,build",
          GITHUB_WORKSPACE: root,
          GITHUB_ACTIONS: "true",
          GITHUB_STEP_SUMMARY: summary,
          GITHUB_OUTPUT: output,
          ATTESTHOOK_METRICS: "0",
        },
        shell: false,
        stdio: ["ignore", "pipe", "pipe"],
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
  });
  let markerExists = true;
  try {
    await access(marker);
  } catch {
    markerExists = false;
  }
  const summaryText = await readFile(summary, "utf8");
  const outputText = await readFile(output, "utf8");
  const report = {
    exitCode: result.code,
    forgedArgvExecuted: markerExists,
    summaryVerified: summaryText.includes("VERIFIED"),
    output: outputText.trim(),
    cliJson: JSON.parse(result.stdout),
  };
  const forbidden = await new Promise<{ code: number; stderr: string }>(
    (resolveResult, reject) => {
      const child = spawn(
        process.execPath,
        [join(projectRoot, "action", "dist", "index.js")],
        {
          cwd: projectRoot,
          env: {
            ...process.env,
            GITHUB_WORKSPACE: root,
            GITHUB_ACTIONS: "true",
            GITHUB_EVENT_NAME: "pull_request_target",
            ATTESTHOOK_METRICS: "0",
          },
          shell: false,
          stdio: ["ignore", "ignore", "pipe"],
        },
      );
      const stderr: Buffer[] = [];
      child.stderr.on("data", (chunk: Buffer) => stderr.push(chunk));
      child.once("error", reject);
      child.once("close", (code) =>
        resolveResult({
          code: code ?? 1,
          stderr: Buffer.concat(stderr).toString("utf8"),
        }),
      );
    },
  );
  Object.assign(report, {
    pullRequestTargetRefused:
      forbidden.code !== 0 && forbidden.stderr.includes("refuses"),
  });
  const evidenceReport = structuredClone(report);
  for (const verdict of evidenceReport.cliJson.verdicts) {
    verdict.receiptId = "<generated>";
  }
  await mkdir(join(projectRoot, "artifacts", "validation"), {
    recursive: true,
  });
  await writeFile(
    join(projectRoot, "artifacts", "validation", "action-smoke.json"),
    `${JSON.stringify(evidenceReport, null, 2)}\n`,
  );
  process.stdout.write(`${JSON.stringify(report)}\n`);
  if (
    result.code !== 0 ||
    markerExists ||
    !summaryText.includes("VERIFIED") ||
    !outputText.includes("verified=true") ||
    !(report as typeof report & { pullRequestTargetRefused: boolean })
      .pullRequestTargetRefused
  )
    process.exitCode = 1;
} finally {
  await rm(root, { recursive: true, force: true });
}
