import { appendFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import type { ClaimType, VerdictName } from "../domain/types.js";
import { VERSION } from "../version.js";
import { safeRepositoryPath } from "../lib/safe-path.js";
import { readLimited } from "../lib/io.js";

type Event =
  | {
      event: "init_completed";
      adapter: string;
      durationBucket: string;
      result: string;
    }
  | {
      event: "receipt_created";
      claimType: ClaimType;
      result: string;
      durationBucket: string;
    }
  | {
      event: "gate_evaluated";
      claimType: ClaimType;
      verdict: VerdictName;
      reasonCode: string;
    }
  | {
      event: "adapter_invoked";
      adapter: string;
      adapterEvent: string;
      claimBlockPresent: boolean;
      result: string;
    }
  | { event: "ci_verified"; claimType: ClaimType; verdict: VerdictName }
  | { event: "demo_completed"; durationBucket: string; result: string };

export function durationBucket(durationMs: number): string {
  if (durationMs < 1_000) return "lt1s";
  if (durationMs < 10_000) return "1s-10s";
  if (durationMs < 60_000) return "10s-60s";
  return "gte60s";
}

export async function recordEvent(
  stateDir: string,
  input: Event,
): Promise<void> {
  if (process.env.ATTESTHOOK_METRICS === "0") return;
  const path = await safeRepositoryPath(
    stateDir,
    "metrics/events.ndjson",
    "metrics path",
  );
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  const event = {
    schemaVersion: "attesthook.metrics-event/v1",
    day: new Date().toISOString().slice(0, 10),
    cliVersion: VERSION,
    ...input,
  };
  await appendFile(path, `${JSON.stringify(event)}\n`, {
    encoding: "utf8",
    mode: 0o600,
  });
}

export async function exportMetrics(
  stateDir: string,
  sinceDays: number,
): Promise<Record<string, unknown>> {
  const path = await safeRepositoryPath(
    stateDir,
    "metrics/events.ndjson",
    "metrics path",
  );
  let raw = "";
  try {
    raw = (await readLimited(path, 16 * 1024 * 1024, "metrics")).toString(
      "utf8",
    );
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  const cutoff = Date.now() - sinceDays * 86_400_000;
  const counts: Record<string, Record<string, number>> = {};
  for (const line of raw.split("\n").filter(Boolean)) {
    try {
      const event = JSON.parse(line) as { day?: string; event?: string };
      if (
        !event.day ||
        !event.event ||
        Date.parse(`${event.day}T00:00:00Z`) < cutoff
      )
        continue;
      counts[event.day] ??= {};
      counts[event.day]![event.event] =
        (counts[event.day]![event.event] ?? 0) + 1;
    } catch {
      // Invalid local metric records do not affect verification.
    }
  }
  return {
    schemaVersion: "attesthook.metrics-export/v1",
    sinceDays,
    versions: [VERSION],
    dailyCounts: counts,
  };
}
