import { exportMetrics } from "../storage/events.js";
import type { CommonOptions } from "./context.js";
import { commandContext, writeResult } from "./context.js";

export async function metricsExportCommand(
  since: string,
  options: CommonOptions,
): Promise<number> {
  const match = /^(\d+)d$/.exec(since);
  if (!match)
    throw new Error("--since must be an integer number of days, e.g. 7d");
  const days = Number(match[1]);
  if (days < 1 || days > 7)
    throw new Error("P0 metrics retention supports 1d through 7d");
  const context = await commandContext(options);
  writeResult(await exportMetrics(context.stateDir, days));
  return 0;
}
