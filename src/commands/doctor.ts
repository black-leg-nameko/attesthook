import { access, constants } from "node:fs/promises";
import { join } from "node:path";
import { validateConfig } from "../domain/schemas.js";
import { findGitRoot, requireGitVersion } from "../git/repository.js";
import { loadConfig } from "../storage/config.js";
import { AttesthookError } from "../lib/errors.js";
import type { CommonOptions } from "./context.js";
import { commandContext, writeResult } from "./context.js";

interface Check {
  name: string;
  status: "PASS" | "WARN" | "FAIL";
  detail: string;
}

export async function doctorCommand(options: CommonOptions): Promise<number> {
  const checks: Check[] = [];
  checks.push({
    name: "node",
    status: Number(process.versions.node.split(".")[0]) >= 22 ? "PASS" : "FAIL",
    detail: process.version,
  });
  let root = "";
  try {
    root = await findGitRoot();
    checks.push({
      name: "repository",
      status: "PASS",
      detail: "Git repository detected",
    });
    checks.push({
      name: "git",
      status: "PASS",
      detail: await requireGitVersion(root),
    });
  } catch (error) {
    checks.push({
      name: "repository",
      status: "FAIL",
      detail: error instanceof Error ? error.message : String(error),
    });
  }
  if (root) {
    try {
      validateConfig(await loadConfig(root));
      checks.push({
        name: "config",
        status: "PASS",
        detail: "schema attesthook.config/v1",
      });
    } catch (error) {
      checks.push({
        name: "config",
        status: "FAIL",
        detail: error instanceof Error ? error.message : String(error),
      });
    }
    try {
      const context = await commandContext(options);
      await access(context.stateDir, constants.W_OK);
      checks.push({ name: "state", status: "PASS", detail: "writable" });
    } catch (error) {
      const unsafeState =
        error instanceof AttesthookError &&
        error.reasonCode.startsWith("REPOSITORY_PATH_");
      checks.push({
        name: "state",
        status: unsafeState ? "FAIL" : "WARN",
        detail: unsafeState
          ? error.message
          : "will be created on first run or is not writable",
      });
    }
    const claude = join(root, ".claude", "settings.json");
    const codex = join(root, ".codex", "hooks.json");
    const installed = await Promise.all(
      [claude, codex].map(async (path) =>
        access(path).then(
          () => true,
          () => false,
        ),
      ),
    );
    checks.push({
      name: "hooks",
      status: installed.some(Boolean) ? "PASS" : "WARN",
      detail: installed.some(Boolean)
        ? "vendor hook file present"
        : "run attesthook init --adapter <vendor>",
    });
    if (installed[1])
      checks.push({
        name: "codex-trust",
        status: "WARN",
        detail:
          "project-local hooks require explicit user trust; approve them in the Codex UI",
      });
  }
  checks.push({
    name: "binary",
    status: "PASS",
    detail: process.argv[1] ?? "attesthook",
  });
  const exitCode = checks.some((check) => check.status === "FAIL") ? 3 : 0;
  const format = options.format ?? (process.stdout.isTTY ? "text" : "json");
  if (format === "json")
    writeResult({ schemaVersion: "attesthook.doctor/v1", checks, exitCode });
  else
    process.stdout.write(
      `${checks.map((check) => `${check.status.padEnd(4)} ${check.name.padEnd(14)} ${check.detail}`).join("\n")}\n`,
    );
  return exitCode;
}
