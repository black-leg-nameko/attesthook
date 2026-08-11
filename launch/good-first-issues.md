# Good first issue drafts

Create these only after the public repository exists. Re-check that each is still unclaimed and still useful, then apply `good first issue` plus the suggested area label. Do not manufacture activity by creating issues that maintainers do not intend to accept.

## 1. Add a macOS packaging smoke test

**Labels:** `good first issue`, `testing`, `macos`

Add a GitHub Actions macOS job that packs the release candidate, installs it in an isolated temporary repository with lifecycle scripts disabled, runs `attesthook demo --format json`, and validates the exit code and JSON shape. Keep the existing Linux job. Document observed Node/Git versions.

**Acceptance:** no secrets or write permissions; full-SHA-pinned actions; deterministic assertion; contributor docs updated.

## 2. Cover repository paths containing spaces and non-ASCII text

**Labels:** `good first issue`, `testing`, `git`

Add integration fixtures whose temporary repository path contains spaces and non-ASCII characters. Exercise `run`, snapshot, receipt write, and `verify`; do not weaken path checks.

**Acceptance:** regression tests pass on Linux and do not embed absolute local paths in saved fixtures.

## 3. Document the stdin adapter with a copy-paste fixture

**Labels:** `good first issue`, `documentation`, `adapters`

Add a sanitized example event and expected response under `docs/examples/`, plus commands that pipe the fixture through the built CLI. Cover allow and block responses without claiming vendor compatibility.

**Acceptance:** examples validate against the shipped schema in CI.

## 4. Add a receipt-size boundary table to the docs

**Labels:** `good first issue`, `documentation`, `security`

Turn the config, claim, adapter input, preview, artifact, and receipt caps into one user-facing table linked from `SECURITY.md`. Explain which inputs fail the command versus create a failed receipt.

**Acceptance:** every number matches runtime constants/schema and has a source-code link.

## 5. Add a malformed hook-config fixture matrix

**Labels:** `good first issue`, `testing`, `hooks`

Extend init/adapter tests with existing Claude/Codex JSON files containing unexpected arrays, scalars, duplicate attesthook hooks, and unrelated valid hooks. Verify safe structures merge idempotently and ambiguous structures remain byte-identical after refusal.

**Acceptance:** no vendor file is overwritten after a refused merge; tests cover both adapters.

## 6. Add a human-readable JSON Schema validation example

**Labels:** `good first issue`, `documentation`, `schemas`

Provide a tiny Node.js example that validates a claim and receipt using the distributed schemas. Keep it offline and avoid introducing a new production dependency.

**Acceptance:** example runs against the packed tarball in CI and documents schema-version handling.
