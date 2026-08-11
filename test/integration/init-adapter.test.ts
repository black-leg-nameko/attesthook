import { afterEach, describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { mergedHookFile } from "../../src/init/merge-hooks.js";
import { atomicWrite } from "../../src/storage/atomic-write.js";
import {
  evaluateStop,
  normalizeStdinEvent,
} from "../../src/adapters/common.js";
import { tempGitRepo } from "../helpers.js";

const cleanups: Array<() => Promise<void>> = [];
afterEach(async () => {
  while (cleanups.length) await cleanups.pop()!();
});

describe("hook merges and adapters", () => {
  it("preserves existing Claude hooks and is byte-idempotent", async () => {
    const repo = await tempGitRepo();
    cleanups.push(repo.cleanup);
    const path = join(repo.root, ".claude", "settings.json");
    await atomicWrite(
      path,
      `${JSON.stringify({ hooks: { Stop: [{ hooks: [{ type: "command", command: "existing-hook" }] }] } }, null, 2)}\n`,
    );
    const first = await mergedHookFile(repo.root, "claude-code");
    await atomicWrite(first.path, first.data);
    const second = await mergedHookFile(repo.root, "claude-code");
    expect(second.data).toBe(first.data);
    expect(await readFile(path, "utf8")).toContain("existing-hook");
  });

  it("writes Codex matcher groups and remains idempotent", async () => {
    const repo = await tempGitRepo();
    cleanups.push(repo.cleanup);
    const first = await mergedHookFile(repo.root, "codex");
    await atomicWrite(first.path, first.data);
    const second = await mergedHookFile(repo.root, "codex");
    expect(second.data).toBe(first.data);
    expect(JSON.parse(first.data).hooks.Stop[0].hooks[0]).toMatchObject({
      type: "command",
      command: "attesthook adapter codex --event stop",
    });
  });

  it("refuses ambiguous duplicate attesthook hook commands", async () => {
    const repo = await tempGitRepo();
    cleanups.push(repo.cleanup);
    const path = join(repo.root, ".claude", "settings.json");
    const command = "attesthook adapter claude-code --event stop";
    await atomicWrite(
      path,
      `${JSON.stringify({ hooks: { Stop: [{ hooks: [{ type: "command", command }] }, { hooks: [{ type: "command", command }] }] } })}\n`,
    );
    await expect(mergedHookFile(repo.root, "claude-code")).rejects.toThrow(
      "duplicate",
    );
  });

  it("normalizes strict stdin events without retaining session identifiers", () => {
    const event = normalizeStdinEvent({
      schemaVersion: "attesthook.adapter-event/v1",
      event: "agent.stop",
      cwd: "/tmp/repo",
      sessionId: "never-store-me",
      stopHookActive: false,
      lastAssistantMessage: "done",
    });
    expect(event).toEqual({
      cwd: "/tmp/repo",
      stopHookActive: false,
      lastAssistantMessage: "done",
    });
    expect(JSON.stringify(event)).not.toContain("never-store-me");
  });

  it("allows natural language without a marker and never calls it verified", async () => {
    const result = await evaluateStop({
      cwd: "/does/not/matter",
      stopHookActive: false,
      lastAssistantMessage: "All tests pass.",
    });
    expect(result.action).toBe("allow");
    expect(result.reasonCode).toBe("CLAIM_BLOCK_ABSENT");
    expect(result.message).not.toContain("verified");
  });
});
