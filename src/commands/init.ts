import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { spawn } from "node:child_process";
import type { ClaimConfig, ClaimType, Config } from "../domain/types.js";
import { validateConfig } from "../domain/schemas.js";
import { AttesthookError } from "../lib/errors.js";
import { readLimited } from "../lib/io.js";
import { safeRepositoryPath } from "../lib/safe-path.js";
import { detectPackage } from "../init/detect.js";
import { mergedHookFile } from "../init/merge-hooks.js";
import { atomicWrite } from "../storage/atomic-write.js";
import { durationBucket, recordEvent } from "../storage/events.js";
import type { CommonOptions } from "./context.js";
import { commandContext, writeResult } from "./context.js";
import { VERSION } from "../version.js";

async function promptArgv(type: ClaimType): Promise<string[] | null> {
  const readline = createInterface({
    input: process.stdin,
    output: process.stderr,
  });
  try {
    const answer = await readline.question(
      `Enter ${type} argv as a JSON array, or blank to skip: `,
    );
    if (!answer.trim()) return null;
    const value: unknown = JSON.parse(answer);
    if (
      !Array.isArray(value) ||
      value.length === 0 ||
      value.some((part) => typeof part !== "string" || !part)
    )
      throw new Error("not argv");
    return value;
  } catch {
    throw new AttesthookError(
      `Invalid ${type} argv; expected e.g. [\"pnpm\",\"test\"]`,
      3,
      "ARGV_INVALID",
    );
  } finally {
    readline.close();
  }
}

function claimConfig(argv: string[]): ClaimConfig {
  return { argv, maxAgeSeconds: 600, timeoutSeconds: 900 };
}

async function maybeReadConfig(path: string): Promise<Config | null> {
  try {
    const data = await readLimited(path, 65_536, "config");
    return validateConfig(JSON.parse(data.toString("utf8")));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    if (error instanceof AttesthookError) throw error;
    throw new AttesthookError(
      "Existing config cannot be safely merged",
      3,
      "CONFIG_INVALID",
    );
  }
}

function hasLocalDependency(packageJson: Record<string, unknown>): boolean {
  for (const key of [
    "dependencies",
    "devDependencies",
    "optionalDependencies",
  ]) {
    const dependencies = packageJson[key];
    if (
      dependencies &&
      typeof dependencies === "object" &&
      "attesthook" in dependencies
    )
      return true;
  }
  return packageJson.name === "attesthook";
}

async function installLocalDependency(
  root: string,
  manager: string,
): Promise<void> {
  const specifier = `attesthook@${VERSION}`;
  const argsByManager: Record<string, string[]> = {
    npm: [
      "install",
      "--save-dev",
      "--save-exact",
      "--ignore-scripts",
      specifier,
    ],
    pnpm: ["add", "--save-dev", "--save-exact", "--ignore-scripts", specifier],
    yarn: ["add", "--dev", "--exact", "--ignore-scripts", specifier],
    bun: ["add", "--dev", "--exact", "--ignore-scripts", specifier],
  };
  const args = argsByManager[manager];
  if (!args)
    throw new AttesthookError(
      `Unsupported package manager: ${manager}`,
      3,
      "PACKAGE_MANAGER_UNSUPPORTED",
    );
  const exitCode = await new Promise<number>((resolveExit, reject) => {
    const child = spawn(manager, args, {
      cwd: root,
      env: process.env,
      shell: false,
      stdio: ["ignore", "pipe", "pipe"],
    });
    child.stdout.pipe(process.stderr);
    child.stderr.pipe(process.stderr);
    child.once("error", reject);
    child.once("close", (code) => resolveExit(code ?? 1));
  });
  if (exitCode !== 0)
    throw new AttesthookError(
      `${manager} could not add exact local attesthook dependency`,
      3,
      "PACKAGE_INSTALL_FAILED",
    );
}

export async function initCommand(
  adapter: "claude-code" | "codex" | "stdin",
  options: CommonOptions & { yes?: boolean },
): Promise<number> {
  const started = Date.now();
  const context = await commandContext(options);
  const configPath = await safeRepositoryPath(
    context.root,
    ".attesthook/config.json",
    "config path",
  );
  const existing = await maybeReadConfig(configPath);
  const detected = await detectPackage(context.root);
  let config = existing;
  if (!config) {
    const claims: Partial<Record<ClaimType, ClaimConfig>> = {};
    for (const type of ["tests", "build"] as const) {
      let argv = detected.commands[type] ?? null;
      if (!argv && !options.yes && process.stdin.isTTY)
        argv = await promptArgv(type);
      if (argv) claims[type] = claimConfig(argv);
    }
    if (Object.keys(claims).length === 0) {
      throw new AttesthookError(
        "Could not safely detect test/build commands. Re-run interactively or create .attesthook/config.json with explicit argv.",
        3,
        "COMMAND_DETECTION_EMPTY",
      );
    }
    config = validateConfig({
      $schema: "https://attesthook.dev/schemas/config-v1.json",
      schemaVersion: "attesthook.config/v1",
      claims,
      policy: { mode: "claims-only", maxStopRetries: 1 },
      storage: {
        retentionDays: 7,
        maxReceiptBytes: 65_536,
        previewBytes: 4_096,
      },
    });
  }
  const writes: Array<{ path: string; data: string }> = [];
  if (!existing)
    writes.push({
      path: configPath,
      data: `${JSON.stringify(config, null, 2)}\n`,
    });
  writes.push({
    path: await safeRepositoryPath(
      context.root,
      ".attesthook/.gitignore",
      "state ignore path",
    ),
    data: "receipts/\nmetrics/\ntmp/\n",
  });
  if (adapter !== "stdin")
    writes.push(await mergedHookFile(context.root, adapter));
  let dependency = "not-applicable";
  if (
    detected.packageJson &&
    detected.packageManager &&
    !hasLocalDependency(detected.packageJson)
  ) {
    await installLocalDependency(context.root, detected.packageManager);
    dependency = `installed:${VERSION}`;
  } else if (detected.packageJson) dependency = "unchanged";
  for (const write of writes) await atomicWrite(write.path, write.data);
  await recordEvent(context.stateDir, {
    event: "init_completed",
    adapter,
    durationBucket: durationBucket(Date.now() - started),
    result: "success",
  });
  const result = {
    schemaVersion: "attesthook.init-result/v1",
    adapter,
    config: existing ? "unchanged" : "created",
    files: writes.map((write) => write.path.replace(`${context.root}/`, "")),
    trustRequired: adapter === "codex",
    dependency,
  };
  if (context.format === "json") writeResult(result);
  else {
    process.stdout.write(
      `ATTESTHOOK INITIALIZED\nconfig   ${result.config}\nadapter  ${adapter}\n`,
    );
    if (adapter === "codex")
      process.stdout.write(
        "trust    required: review and approve project hooks in Codex; attesthook does not bypass trust\n",
      );
    process.stdout.write("next     attesthook run tests\n");
  }
  return 0;
}
