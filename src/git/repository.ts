import { spawn } from "node:child_process";
import { AttesthookError } from "../lib/errors.js";

export interface GitResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export async function git(
  args: string[],
  cwd: string,
  env?: NodeJS.ProcessEnv,
): Promise<GitResult> {
  return await new Promise((resolve, reject) => {
    const child = spawn("git", args, {
      cwd,
      env: { ...process.env, ...env },
      shell: false,
      stdio: ["ignore", "pipe", "pipe"],
    });
    const stdout: Buffer[] = [];
    const stderr: Buffer[] = [];
    child.stdout.on("data", (chunk: Buffer) => stdout.push(chunk));
    child.stderr.on("data", (chunk: Buffer) => stderr.push(chunk));
    child.once("error", reject);
    child.once("close", (code) =>
      resolve({
        stdout: Buffer.concat(stdout).toString("utf8"),
        stderr: Buffer.concat(stderr).toString("utf8"),
        exitCode: code ?? 1,
      }),
    );
  });
}

export async function findGitRoot(cwd = process.cwd()): Promise<string> {
  const result = await git(["rev-parse", "--show-toplevel"], cwd);
  if (result.exitCode !== 0)
    throw new AttesthookError(
      "Not inside a Git repository",
      3,
      "GIT_REPOSITORY_MISSING",
    );
  return result.stdout.trim();
}

export async function requireGitVersion(cwd: string): Promise<string> {
  const result = await git(["--version"], cwd);
  if (result.exitCode !== 0)
    throw new AttesthookError("Git is unavailable", 3, "GIT_UNAVAILABLE");
  const version = result.stdout.trim().replace(/^git version /, "");
  const [major = 0, minor = 0] = version.split(".").map(Number);
  if (major < 2 || (major === 2 && minor < 39))
    throw new AttesthookError(
      `Git 2.39+ is required (found ${version})`,
      3,
      "GIT_VERSION_UNSUPPORTED",
    );
  return version;
}
