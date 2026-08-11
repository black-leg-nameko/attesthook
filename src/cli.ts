#!/usr/bin/env node
import { Command, Option } from "commander";
import type { ClaimType } from "./domain/types.js";
import { adapterCommand } from "./commands/adapter.js";
import { ciCommand } from "./commands/ci.js";
import { demoCommand } from "./commands/demo.js";
import { doctorCommand } from "./commands/doctor.js";
import { gateCommand } from "./commands/gate.js";
import { initCommand } from "./commands/init.js";
import { metricsExportCommand } from "./commands/metrics.js";
import { runCommand } from "./commands/run.js";
import { verifyCommand } from "./commands/verify.js";
import { AttesthookError, errorMessage } from "./lib/errors.js";
import { VERSION } from "./version.js";

const program = new Command();
program
  .name("attesthook")
  .enablePositionalOptions()
  .description(
    "Bind test/build claims to execution receipts and the exact Git working tree.",
  )
  .version(VERSION)
  .addOption(new Option("--format <format>").choices(["text", "json"]))
  .option("--no-color", "disable ANSI color")
  .option(
    "--state-dir <path>",
    "state directory relative to Git root",
    ".attesthook",
  )
  .showHelpAfterError();

program
  .command("init")
  .requiredOption("--adapter <adapter>", "agent adapter", (value: string) => {
    if (!["claude-code", "codex", "stdin"].includes(value))
      throw new Error("adapter must be claude-code, codex, or stdin");
    return value as "claude-code" | "codex" | "stdin";
  })
  .option(
    "--yes",
    "accept safe detected defaults; fail if commands are unknown",
  )
  .action(async (options, command) =>
    setExit(
      await initCommand(options.adapter, {
        ...command.optsWithGlobals(),
        yes: options.yes,
      }),
    ),
  );

program
  .command("run")
  .argument("<claim>", "tests or build")
  .argument("[argv...]", "one-run argv override after --")
  .option(
    "--artifact <path>",
    "artifact to hash; repeatable",
    (value, previous: string[] = []) => [...previous, value],
    [],
  )
  .allowUnknownOption(true)
  .passThroughOptions()
  .action(async (claim: string, argv: string[], options, command) => {
    if (claim !== "tests" && claim !== "build")
      throw new AttesthookError(
        `Unsupported claim type: ${claim}`,
        3,
        "CLAIM_TYPE_UNSUPPORTED",
      );
    setExit(
      await runCommand(claim, argv[0] === "--" ? argv.slice(1) : argv, {
        ...command.optsWithGlobals(),
        artifact: options.artifact,
      }),
    );
  });

program
  .command("gate")
  .option("--claim-file <path>", "read the assistant message from a file")
  .option("--stdin", "read the assistant message from stdin")
  .action(async (options, command) =>
    setExit(await gateCommand({ ...command.optsWithGlobals(), ...options })),
  );

program
  .command("verify")
  .option("--receipt <path>", "verify one receipt file")
  .action(async (options, command) =>
    setExit(
      await verifyCommand({
        ...command.optsWithGlobals(),
        receipt: options.receipt,
      }),
    ),
  );

program
  .command("ci")
  .option(
    "--claim <type>",
    "required claim; repeatable",
    (value: string, previous: ClaimType[] = []) => {
      if (value !== "tests" && value !== "build")
        throw new Error("claim must be tests or build");
      return [...previous, value as ClaimType];
    },
    [],
  )
  .action(async (options, command) =>
    setExit(await ciCommand(options.claim, command.optsWithGlobals())),
  );

program
  .command("adapter")
  .argument("<adapter>", "claude-code, codex, or stdin")
  .requiredOption("--event <event>", "session-start or stop")
  .action(async (adapter: string, options, command) => {
    if (!["claude-code", "codex", "stdin"].includes(adapter))
      throw new AttesthookError(
        "Unsupported adapter",
        3,
        "ADAPTER_UNSUPPORTED",
      );
    if (!["session-start", "stop"].includes(options.event))
      throw new AttesthookError(
        "Unsupported adapter event",
        3,
        "ADAPTER_EVENT_UNSUPPORTED",
      );
    setExit(
      await adapterCommand(
        adapter as "claude-code" | "codex" | "stdin",
        options.event as "session-start" | "stop",
        command.optsWithGlobals(),
      ),
    );
  });

program
  .command("doctor")
  .action(async (_options, command) =>
    setExit(await doctorCommand(command.optsWithGlobals())),
  );
program
  .command("demo")
  .action(async (_options, command) =>
    setExit(await demoCommand(command.optsWithGlobals())),
  );

const metrics = program.command("metrics");
metrics
  .command("export")
  .option("--since <duration>", "aggregation window", "7d")
  .action(async (options, command) =>
    setExit(
      await metricsExportCommand(options.since, command.optsWithGlobals()),
    ),
  );

function setExit(code: number): void {
  process.exitCode = code;
}

function normalizeGlobalOptions(argv: string[]): string[] {
  const prefix = argv.slice(0, 2);
  const input = argv.slice(2);
  const delimiter = input.indexOf("--");
  const parseable = delimiter === -1 ? input : input.slice(0, delimiter);
  const passthrough = delimiter === -1 ? [] : input.slice(delimiter);
  const globals: string[] = [];
  const rest: string[] = [];
  for (let index = 0; index < parseable.length; index++) {
    const value = parseable[index]!;
    if (
      value === "--no-color" ||
      value.startsWith("--format=") ||
      value.startsWith("--state-dir=")
    )
      globals.push(value);
    else if (value === "--format" || value === "--state-dir") {
      globals.push(value);
      if (parseable[index + 1] !== undefined) globals.push(parseable[++index]!);
    } else rest.push(value);
  }
  return [...prefix, ...globals, ...rest, ...passthrough];
}

try {
  await program.parseAsync(normalizeGlobalOptions(process.argv));
} catch (error) {
  const debug = process.env.ATTESTHOOK_DEBUG === "1";
  const exitCode = error instanceof AttesthookError ? error.exitCode : 3;
  const reasonCode =
    error instanceof AttesthookError ? error.reasonCode : "INTERNAL_ERROR";
  if (program.opts().format === "json")
    process.stdout.write(
      `${JSON.stringify({ schemaVersion: "attesthook.error/v1", error: reasonCode, message: errorMessage(error), exitCode })}\n`,
    );
  else
    process.stderr.write(`attesthook: ${reasonCode}: ${errorMessage(error)}\n`);
  if (debug && error instanceof Error && error.stack)
    process.stderr.write(`${error.stack}\n`);
  process.exitCode = exitCode;
}
