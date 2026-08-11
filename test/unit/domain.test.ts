import { describe, expect, it } from "vitest";
import { canonicalize } from "../../src/domain/canonicalize.js";
import { parseClaimBlock } from "../../src/domain/claim.js";
import { validateConfig } from "../../src/domain/schemas.js";
import { redactOutput } from "../../src/execution/redactor.js";
import { normalizeArtifactPath } from "../../src/execution/artifacts.js";
import { TEST_CONFIG } from "../helpers.js";

describe("deterministic domain boundaries", () => {
  it("canonicalizes object keys recursively", () => {
    expect(canonicalize({ z: 1, a: { y: 2, b: 3 } })).toBe(
      '{"a":{"b":3,"y":2},"z":1}',
    );
  });

  it("accepts exactly one strict claim block and ignores prose", () => {
    const id = "01K2ABCDEF0123456789XYZ123";
    const parsed = parseClaimBlock(
      `Tests are done.\nATTESTHOOK_CLAIM_BEGIN\n{\"schemaVersion\":\"attesthook.claim/v1\",\"claims\":[{\"type\":\"tests\",\"result\":\"passed\",\"receiptId\":\"${id}\"}]}\nATTESTHOOK_CLAIM_END`,
    );
    expect(parsed.kind).toBe("claim");
    expect(parseClaimBlock("tests pass")).toEqual({ kind: "none" });
  });

  it("fail-closes malformed, duplicate, unknown and oversized claims", () => {
    expect(
      parseClaimBlock("ATTESTHOOK_CLAIM_BEGIN\n{}\nATTESTHOOK_CLAIM_END").kind,
    ).toBe("error");
    expect(
      parseClaimBlock(
        "ATTESTHOOK_CLAIM_BEGIN\n{}\nATTESTHOOK_CLAIM_END\nATTESTHOOK_CLAIM_BEGIN\n{}\nATTESTHOOK_CLAIM_END",
      ).kind,
    ).toBe("error");
    expect(
      parseClaimBlock(
        `ATTESTHOOK_CLAIM_BEGIN\n${JSON.stringify({ schemaVersion: "attesthook.claim/v1", claims: [{ type: "lint", result: "passed", receiptId: "01K2ABCDEF0123456789XYZ123" }] })}\nATTESTHOOK_CLAIM_END`,
      ).kind,
    ).toBe("error");
    expect(
      parseClaimBlock(
        `ATTESTHOOK_CLAIM_BEGIN\n${"x".repeat(17_000)}\nATTESTHOOK_CLAIM_END`,
      ),
    ).toMatchObject({ kind: "error", reasonCode: "CLAIM_OVERSIZE" });
  });

  it("rejects config unknown keys and oversized argv", () => {
    expect(() => validateConfig({ ...TEST_CONFIG, surprise: true })).toThrow();
    const config = structuredClone(TEST_CONFIG);
    config.claims.tests!.argv = ["x".repeat(33_000)];
    expect(() => validateConfig(config)).toThrow();
  });

  it("redacts environment literals and common secret forms before digest and preview", () => {
    const secret = "super-secret-value";
    const raw = `TOKEN=${secret}\nBearer abcdefghijklmnop\nhttps://user:pass@example.com\nghp_abcdefghijklmnopqrstuvwxyz`;
    const result = redactOutput(raw, 4096, { SERVICE_TOKEN: secret });
    expect(result.preview).not.toContain(secret);
    expect(result.preview).not.toContain("abcdefghijklmnop");
    expect(result.preview).not.toContain("user:pass");
    expect(result.redactionCount).toBeGreaterThanOrEqual(3);
  });

  it("rejects absolute and traversal artifact paths", () => {
    expect(() => normalizeArtifactPath("/etc/passwd")).toThrow();
    expect(() => normalizeArtifactPath("../secret")).toThrow();
    expect(normalizeArtifactPath("dist/result.json")).toBe("dist/result.json");
  });
});
