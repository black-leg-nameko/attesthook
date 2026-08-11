import { appendFile } from "node:fs/promises";
import { ciCommand } from "../src/commands/ci.js";
import type { ClaimType } from "../src/domain/types.js";
import { errorMessage } from "../src/lib/errors.js";

if (process.env.GITHUB_WORKSPACE) process.chdir(process.env.GITHUB_WORKSPACE);
if (process.env.GITHUB_EVENT_NAME === "pull_request_target") {
  process.stderr.write(
    "attesthook Action refuses pull_request_target because it can combine untrusted PR content with privileged credentials. Use pull_request with read-only permissions and no secrets.\n",
  );
  process.exitCode = 3;
}
const rawClaims = (process.env.INPUT_CLAIMS ?? "tests,build")
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);
const claims: ClaimType[] = [];
for (const claim of rawClaims) {
  if (claim !== "tests" && claim !== "build") {
    process.stderr.write(`attesthook: unsupported Action claim: ${claim}\n`);
    process.exitCode = 3;
  } else claims.push(claim);
}
if (!process.exitCode) {
  try {
    process.exitCode = await ciCommand(claims, {
      format: "json",
      stateDir: ".attesthook",
    });
  } catch (error) {
    process.stderr.write(`attesthook Action: ${errorMessage(error)}\n`);
    process.exitCode = 3;
  }
}
if (process.env.GITHUB_OUTPUT)
  await appendFile(
    process.env.GITHUB_OUTPUT,
    `verified=${process.exitCode === 0}\n`,
  );
