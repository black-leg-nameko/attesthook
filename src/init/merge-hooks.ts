import { AttesthookError } from "../lib/errors.js";
import { readLimited } from "../lib/io.js";
import { safeRepositoryPath } from "../lib/safe-path.js";

type JsonObject = Record<string, unknown>;

async function readObject(path: string): Promise<JsonObject> {
  try {
    const value: unknown = JSON.parse(
      (await readLimited(path, 256 * 1024, "hook config")).toString("utf8"),
    );
    if (!value || typeof value !== "object" || Array.isArray(value))
      throw new Error("not an object");
    return value as JsonObject;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw new AttesthookError(
      `Cannot structurally merge ${path}: expected a JSON object`,
      3,
      "HOOK_CONFIG_CONFLICT",
    );
  }
}

function requireObject(
  parent: JsonObject,
  key: string,
  path: string,
): JsonObject {
  if (parent[key] === undefined) parent[key] = {};
  if (
    !parent[key] ||
    typeof parent[key] !== "object" ||
    Array.isArray(parent[key])
  ) {
    throw new AttesthookError(
      `Cannot merge ${path}: ${key} is not an object`,
      3,
      "HOOK_CONFIG_CONFLICT",
    );
  }
  return parent[key] as JsonObject;
}

function addClaudeHook(
  hooks: JsonObject,
  event: "SessionStart" | "Stop",
  command: string,
): void {
  if (hooks[event] === undefined) hooks[event] = [];
  if (!Array.isArray(hooks[event]))
    throw new AttesthookError(
      `Cannot merge Claude hook ${event}: expected array`,
      3,
      "HOOK_CONFIG_CONFLICT",
    );
  const groups = hooks[event] as unknown[];
  const matching = groups.filter(
    (group) =>
      group &&
      typeof group === "object" &&
      Array.isArray((group as JsonObject).hooks) &&
      ((group as JsonObject).hooks as unknown[]).some(
        (hook) =>
          hook &&
          typeof hook === "object" &&
          (hook as JsonObject).type === "command" &&
          (hook as JsonObject).command === command,
      ),
  );
  if (matching.length > 1)
    throw new AttesthookError(
      `Cannot merge Claude hook ${event}: duplicate attesthook commands`,
      3,
      "HOOK_CONFIG_CONFLICT",
    );
  if (matching.length === 0)
    groups.push({ hooks: [{ type: "command", command }] });
}

function addCodexHook(
  hooks: JsonObject,
  event: "SessionStart" | "Stop",
  command: string,
): void {
  if (hooks[event] === undefined) hooks[event] = [];
  if (!Array.isArray(hooks[event]))
    throw new AttesthookError(
      `Cannot merge Codex hook ${event}: expected array`,
      3,
      "HOOK_CONFIG_CONFLICT",
    );
  const groups = hooks[event] as unknown[];
  const matching = groups.filter(
    (group) =>
      group &&
      typeof group === "object" &&
      Array.isArray((group as JsonObject).hooks) &&
      ((group as JsonObject).hooks as unknown[]).some(
        (hook) =>
          hook &&
          typeof hook === "object" &&
          (hook as JsonObject).type === "command" &&
          (hook as JsonObject).command === command,
      ),
  );
  if (matching.length > 1)
    throw new AttesthookError(
      `Cannot merge Codex hook ${event}: duplicate attesthook commands`,
      3,
      "HOOK_CONFIG_CONFLICT",
    );
  if (matching.length === 0)
    groups.push({ hooks: [{ type: "command", command }] });
}

export async function mergedHookFile(
  root: string,
  adapter: "claude-code" | "codex",
): Promise<{ path: string; data: string }> {
  const path = await safeRepositoryPath(
    root,
    adapter === "claude-code" ? ".claude/settings.json" : ".codex/hooks.json",
    `${adapter} hook path`,
  );
  const value = await readObject(path);
  const hooks = requireObject(value, "hooks", path);
  const start = `attesthook adapter ${adapter} --event session-start`;
  const stop = `attesthook adapter ${adapter} --event stop`;
  if (adapter === "claude-code") {
    addClaudeHook(hooks, "SessionStart", start);
    addClaudeHook(hooks, "Stop", stop);
  } else {
    addCodexHook(hooks, "SessionStart", start);
    addCodexHook(hooks, "Stop", stop);
  }
  return { path, data: `${JSON.stringify(value, null, 2)}\n` };
}
