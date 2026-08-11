import { parseClaimBlock } from "../domain/claim.js";
import { gateMessage } from "../commands/gate.js";
import { validateAdapterEvent } from "../domain/schemas.js";

export const SESSION_INSTRUCTION =
  "Use `attesthook run tests` or `attesthook run build` for verification. If your final response makes a positive test/build claim, include exactly one ATTESTHOOK_CLAIM_BEGIN / ATTESTHOOK_CLAIM_END block containing attesthook.claim/v1 JSON and the matching receiptId. Claims without stable evidence are blocked; ordinary prose is not classified.";

export interface NormalizedEvent {
  cwd: string;
  stopHookActive: boolean;
  lastAssistantMessage: string;
}

export function normalizeStdinEvent(value: unknown): NormalizedEvent {
  const event = validateAdapterEvent(value);
  return {
    cwd: event.cwd as string,
    stopHookActive: event.stopHookActive as boolean,
    lastAssistantMessage: event.lastAssistantMessage as string,
  };
}

export function normalizeVendorEvent(value: unknown): NormalizedEvent {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Vendor hook input must be an object");
  const record = value as Record<string, unknown>;
  const cwd = record.cwd;
  const stopHookActive =
    record.stop_hook_active ?? record.stopHookActive ?? false;
  const lastAssistantMessage =
    record.last_assistant_message ?? record.lastAssistantMessage ?? "";
  if (
    typeof cwd !== "string" ||
    !cwd ||
    typeof stopHookActive !== "boolean" ||
    typeof lastAssistantMessage !== "string"
  ) {
    throw new Error(
      "Vendor hook input is missing cwd/stop state/last assistant message",
    );
  }
  return { cwd, stopHookActive, lastAssistantMessage };
}

export async function evaluateStop(event: NormalizedEvent): Promise<{
  action: "allow" | "block";
  reasonCode: string;
  message: string;
  exitCode: 0 | 2;
  claimBlockPresent: boolean;
}> {
  const parsed = parseClaimBlock(event.lastAssistantMessage);
  if (parsed.kind === "none")
    return {
      action: "allow",
      reasonCode: "CLAIM_BLOCK_ABSENT",
      message: "No structured positive claims were present.",
      exitCode: 0,
      claimBlockPresent: false,
    };
  try {
    const result = await gateMessage(
      event.lastAssistantMessage,
      { format: "json" },
      event.cwd,
    );
    if (result.exitCode === 0)
      return {
        action: "allow",
        reasonCode: "EVIDENCE_VERIFIED",
        message: "Structured claims verified.",
        exitCode: 0,
        claimBlockPresent: true,
      };
    const reasons = result.verdicts
      .map((verdict) => `${verdict.claimType}: ${verdict.reasonCode}`)
      .join(", ");
    if (event.stopHookActive) {
      return {
        action: "allow",
        reasonCode: "UNVERIFIED_RETRY_EXHAUSTED",
        message: `ATTESTHOOK UNVERIFIED: ${reasons}. Stop retry already active; allowing stop to prevent a loop.`,
        exitCode: 0,
        claimBlockPresent: true,
      };
    }
    return {
      action: "block",
      reasonCode: "EVIDENCE_UNVERIFIED",
      message: `ATTESTHOOK UNVERIFIED: ${reasons}. Run attesthook run <claim> and emit the matching receiptId.`,
      exitCode: 2,
      claimBlockPresent: true,
    };
  } catch (error) {
    const message = `ATTESTHOOK UNVERIFIED: ${error instanceof Error ? error.message : String(error)}`;
    if (event.stopHookActive)
      return {
        action: "allow",
        reasonCode: "ADAPTER_ERROR_RETRY_EXHAUSTED",
        message,
        exitCode: 0,
        claimBlockPresent: true,
      };
    return {
      action: "block",
      reasonCode: "ADAPTER_ERROR",
      message,
      exitCode: 2,
      claimBlockPresent: true,
    };
  }
}
