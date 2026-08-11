import { sha256 } from "../domain/canonicalize.js";

const SECRET_ENV_NAME =
  /(TOKEN|SECRET|PASSWORD|PASSWD|API_KEY|PRIVATE_KEY|AUTH|COOKIE|CREDENTIAL)/i;

export interface RedactedOutput {
  redacted: string;
  digest: string;
  preview: string;
  rawBytes: number;
  storedBytes: number;
  truncated: boolean;
  redactionCount: number;
}

function replace(
  input: string,
  pattern: RegExp,
  replacement: string,
): { value: string; count: number } {
  let count = 0;
  return { value: input.replace(pattern, () => (count++, replacement)), count };
}

export function redactOutput(
  raw: Uint8Array | string,
  previewBytes = 4096,
  env: NodeJS.ProcessEnv = process.env,
): RedactedOutput {
  const rawBuffer =
    typeof raw === "string" ? Buffer.from(raw) : Buffer.from(raw);
  let value = rawBuffer.toString("utf8");
  let redactionCount = 0;
  const literals = Object.entries(env)
    .filter(
      ([key, secret]) =>
        SECRET_ENV_NAME.test(key) &&
        typeof secret === "string" &&
        Buffer.byteLength(secret) >= 4,
    )
    .map(([, secret]) => secret!)
    .sort((a, b) => b.length - a.length);
  for (const literal of literals) {
    const parts = value.split(literal);
    if (parts.length > 1) {
      redactionCount += parts.length - 1;
      value = parts.join("[REDACTED:env]");
    }
  }
  const patterns: Array<[RegExp, string]> = [
    [/\bBearer\s+[A-Za-z0-9._~+/=-]+/gi, "[REDACTED:bearer]"],
    [/\bBasic\s+[A-Za-z0-9+/=]+/gi, "[REDACTED:basic]"],
    [/\bhttps?:\/\/[^\s/@:]+:[^\s/@]+@/gi, "[REDACTED:url-userinfo]"],
    [
      /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
      "[REDACTED:pem]",
    ],
    [
      /\b(?:gh[opsu]_|github_pat_|sk-(?:live|test)-|AKIA)[A-Za-z0-9_-]{8,}\b/g,
      "[REDACTED:token]",
    ],
    [
      /\b(?:TOKEN|SECRET|PASSWORD|PASSWD|API_KEY|PRIVATE_KEY|AUTH|COOKIE|CREDENTIAL)[A-Z0-9_]*=[^\s]+/gi,
      "[REDACTED:key-value]",
    ],
  ];
  for (const [pattern, replacement] of patterns) {
    const result = replace(value, pattern, replacement);
    value = result.value;
    redactionCount += result.count;
  }
  const encoded = Buffer.from(value);
  const cap = Math.min(Math.max(previewBytes, 0), 4096);
  let previewBuffer = encoded;
  let truncated = false;
  if (encoded.byteLength > cap) {
    const first = Math.min(1024, cap);
    const last = cap - first;
    previewBuffer = Buffer.concat([
      encoded.subarray(0, first),
      encoded.subarray(encoded.byteLength - last),
    ]);
    truncated = true;
  }
  return {
    redacted: value,
    digest: sha256(encoded),
    preview: previewBuffer.toString("utf8"),
    rawBytes: rawBuffer.byteLength,
    storedBytes: previewBuffer.byteLength,
    truncated,
    redactionCount,
  };
}
