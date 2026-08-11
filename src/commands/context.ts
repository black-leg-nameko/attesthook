import { findGitRoot } from "../git/repository.js";
import { safeRepositoryPath } from "../lib/safe-path.js";

export interface CommonOptions {
  format?: "text" | "json";
  color?: boolean;
  stateDir?: string;
}

export interface CommandContext {
  root: string;
  stateDir: string;
  format: "text" | "json";
  color: boolean;
}

export async function commandContext(
  options: CommonOptions,
  cwd = process.cwd(),
): Promise<CommandContext> {
  const root = await findGitRoot(cwd);
  const stateInput = options.stateDir ?? ".attesthook";
  return {
    root,
    stateDir: await safeRepositoryPath(root, stateInput, "state directory"),
    format: options.format ?? (process.stdout.isTTY ? "text" : "json"),
    color: options.color !== false && !process.env.NO_COLOR,
  };
}

export function writeResult(value: unknown): void {
  process.stdout.write(`${JSON.stringify(value)}\n`);
}
