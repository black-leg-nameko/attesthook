import type { CommonOptions } from "./context.js";
import { readStdinLimited, parseJson } from "../lib/io.js";
import {
  evaluateStop,
  normalizeStdinEvent,
  normalizeVendorEvent,
  SESSION_INSTRUCTION,
} from "../adapters/common.js";
import { recordEvent } from "../storage/events.js";
import { commandContext } from "./context.js";

export async function adapterCommand(
  adapter: "claude-code" | "codex" | "stdin",
  eventName: "session-start" | "stop",
  options: CommonOptions,
): Promise<number> {
  const value = parseJson(
    await readStdinLimited(256 * 1024, "adapter input"),
    "adapter input",
  );
  if (eventName === "session-start") {
    const response =
      adapter === "stdin"
        ? {
            schemaVersion: "attesthook.adapter-response/v1",
            event: "agent.session-start",
            action: "allow",
            reasonCode: "INSTRUCTION_ADDED",
            message: SESSION_INSTRUCTION,
          }
        : {
            hookSpecificOutput: {
              hookEventName: "SessionStart",
              additionalContext: SESSION_INSTRUCTION,
            },
          };
    process.stdout.write(`${JSON.stringify(response)}\n`);
    return 0;
  }
  const normalized =
    adapter === "stdin"
      ? normalizeStdinEvent(value)
      : normalizeVendorEvent(value);
  const result = await evaluateStop(normalized);
  const context = await commandContext(options, normalized.cwd);
  await recordEvent(context.stateDir, {
    event: "adapter_invoked",
    adapter,
    adapterEvent: eventName,
    claimBlockPresent: result.claimBlockPresent,
    result: result.action,
  });
  const response =
    adapter === "stdin"
      ? {
          schemaVersion: "attesthook.adapter-response/v1",
          event: "agent.stop",
          action: result.action,
          reasonCode: result.reasonCode,
          message: result.message,
        }
      : result.action === "block"
        ? { decision: "block", reason: result.message }
        : result.reasonCode.includes("RETRY_EXHAUSTED")
          ? { systemMessage: result.message }
          : {};
  process.stdout.write(`${JSON.stringify(response)}\n`);
  return adapter === "stdin" ? result.exitCode : 0;
}
