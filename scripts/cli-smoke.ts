import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { spawn } from "node:child_process";

const cli = resolve("dist/cli.js");
const directory = resolve("artifacts/validation");
await mkdir(directory, { recursive: true });

async function run(
  format: "text" | "json",
): Promise<{ code: number; stdout: string; stderr: string }> {
  return await new Promise((resolveResult, reject) => {
    const child = spawn(process.execPath, [cli, "--format", format, "demo"], {
      env: { ...process.env, NO_COLOR: "1", ATTESTHOOK_METRICS: "0" },
      shell: false,
      stdio: ["ignore", "pipe", "pipe"],
    });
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
}

const textResult = await run("text");
const jsonResult = await run("json");
const parsed = JSON.parse(jsonResult.stdout) as {
  verdict?: { verdict?: string; receiptId?: string };
};
const evidence = structuredClone(parsed);
if (evidence.verdict?.receiptId) evidence.verdict.receiptId = "<generated>";
await writeFile(resolve(directory, "cli-demo.txt"), textResult.stdout);
await writeFile(
  resolve(directory, "cli-demo.json"),
  `${JSON.stringify(evidence, null, 2)}\n`,
);
process.stdout.write(
  `${JSON.stringify({ textExitCode: textResult.code, jsonExitCode: jsonResult.code, jsonParsed: true, verdict: parsed.verdict?.verdict })}\n`,
);
if (
  textResult.code !== 0 ||
  jsonResult.code !== 0 ||
  parsed.verdict?.verdict !== "FAILED"
)
  process.exitCode = 1;
