import { describe, expect, it } from "vitest";
import { runCorpus } from "../../src/benchmark/corpus.js";

describe("100-fixture technical kill gate", () => {
  it("meets every Day 7 technical threshold deterministically", async () => {
    const first = await runCorpus();
    const second = await runCorpus();
    expect(first.results).toHaveLength(100);
    expect(first.metrics.falsePositiveClaimRecall).toBeGreaterThanOrEqual(0.95);
    expect(first.metrics.truePositiveFalseBlockRate).toBeLessThan(0.01);
    expect(first.metrics.staleDetectionRate).toBe(1);
    expect(first.metrics.mismatches).toBe(0);
    expect(first.results).toEqual(second.results);
    expect(first.metrics.claudeFixtures).toBeGreaterThanOrEqual(40);
    expect(first.metrics.codexFixtures).toBeGreaterThanOrEqual(40);
    expect(first.metrics.stdinFixtures).toBeGreaterThanOrEqual(20);
  });
});
