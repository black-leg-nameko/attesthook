import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { runCorpus } from "../src/benchmark/corpus.js";

const report = await runCorpus();
const directory = resolve("artifacts/validation");
await mkdir(directory, { recursive: true });
await writeFile(
  resolve(directory, "corpus-results.json"),
  `${JSON.stringify({ schemaVersion: "attesthook.corpus-results/v1", ...report }, null, 2)}\n`,
);
await writeFile(
  resolve(directory, "corpus-results.csv"),
  `id,adapter,category,gold,actual,reasonCode\n${report.results.map((result) => [result.id, result.adapter, result.category, result.gold, result.actual, result.reasonCode].join(",")).join("\n")}\n`,
);
process.stdout.write(`${JSON.stringify(report.metrics)}\n`);
if (
  report.metrics.falsePositiveClaimRecall! < 0.95 ||
  report.metrics.truePositiveFalseBlockRate! >= 0.01 ||
  report.metrics.staleDetectionRate! !== 1 ||
  report.metrics.mismatches! !== 0
) {
  process.exitCode = 1;
}
