import { validateClaim } from "./schemas.js";
import type { ClaimEnvelope } from "./types.js";

export const CLAIM_BEGIN = "ATTESTHOOK_CLAIM_BEGIN";
export const CLAIM_END = "ATTESTHOOK_CLAIM_END";
const MAX_CLAIM_BYTES = 16 * 1024;

export type ClaimParseResult =
  | { kind: "none" }
  | { kind: "claim"; envelope: ClaimEnvelope }
  | { kind: "error"; reasonCode: string; message: string };

export function parseClaimBlock(message: string): ClaimParseResult {
  const lines = message.replaceAll("\r\n", "\n").split("\n");
  const starts = lines.flatMap((line, index) =>
    line === CLAIM_BEGIN ? [index] : [],
  );
  const ends = lines.flatMap((line, index) =>
    line === CLAIM_END ? [index] : [],
  );
  if (starts.length === 0 && ends.length === 0) return { kind: "none" };
  if (starts.length !== 1 || ends.length !== 1 || ends[0]! <= starts[0]!) {
    return {
      kind: "error",
      reasonCode: "CLAIM_DELIMITER_INVALID",
      message: "Expected exactly one claim block",
    };
  }
  const payload = lines.slice(starts[0]! + 1, ends[0]).join("\n");
  if (Buffer.byteLength(payload) > MAX_CLAIM_BYTES) {
    return {
      kind: "error",
      reasonCode: "CLAIM_OVERSIZE",
      message: "Claim payload exceeds 16 KiB",
    };
  }
  try {
    return { kind: "claim", envelope: validateClaim(JSON.parse(payload)) };
  } catch (error) {
    return {
      kind: "error",
      reasonCode: "CLAIM_SCHEMA_INVALID",
      message: error instanceof Error ? error.message : "Invalid claim",
    };
  }
}
