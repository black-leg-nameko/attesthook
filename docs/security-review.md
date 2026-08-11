# Defensive security and quality review

- Review date: 2026-08-11 (Asia/Tokyo)
- Scope: `attesthook` 0.1.0 CLI, local storage, Git snapshotting, adapters, bundled GitHub Action, package/release workflows, and publishable repository assets
- Authorization: first-party repository explicitly assigned for defensive pre-launch review
- Reviewer verdict: **PASS — 0 open Critical, 0 open High**
- Gate C: security portion passed; external GitHub/npm settings and user publication approval remain manual gates

## Assumptions

- The target is this repository and its local test fixtures; no third-party system was tested.
- Initial users run the Node.js CLI in macOS/Linux Git repositories and may let coding agents invoke it.
- Core mode is local-only: no account, server, telemetry, payment, browser automation, or product network request exists.
- Repository files, agent messages, receipts, command output, hook events, and PR content are untrusted inputs.
- A malicious repository owner, compromised host/Git binary, or colluding user and agent is outside the v0.1 proof boundary, but obvious unsafe-repository paths are still rejected.
- Receipts are tamper-evident, not signed. The review does not treat their SHA-256 digest as authentication.
- Public GitHub/npm configuration does not exist yet and was reviewed as code/checklists only.
- External 20-user demand validation, a 100-session real-vendor hook-delivery study, and macOS execution have not occurred.

## Lightweight threat model

1. **Assets:** correctness of `VERIFIED`, exact Git-tree binding, command exit status, local receipt privacy, user repository files, and CI credentials.
2. **Entry points:** CLI argv/stdin/files, `.attesthook/config.json`, claim/receipt JSON, vendor hook JSON, artifact paths/content, environment, Git metadata, Action inputs, and PR changes.
3. **Trust boundary:** agent-authored claim crosses into a deterministic gate; a claim never supplies executable argv.
4. **Trust boundary:** checked-in config crosses into local/CI process execution and must be reviewed as code.
5. **Trust boundary:** repository paths cross into filesystem reads, writes, hashing, and retention deletion.
6. **Trust boundary:** untrusted PR code may run test/build commands, so it must not receive secrets, OIDC, or write permission.
7. **Likely attacker/error:** a mistaken or opportunistic agent reusing stale evidence, changing argv, forging receipt fields, or supplying unsafe paths.
8. **Likely failure:** oversized/corrupt files or output causing resource exhaustion or ambiguous integration state.
9. **Out-of-scope adversary:** one that can replace the binary, Git object database, host filesystem, or recompute unsigned receipts while colluding with the user.
10. **Security goal:** fail closed with a bounded error and never upgrade mismatched command/tree/config evidence to `VERIFIED`.

## Findings and remediation

| ID | Severity | Impact and attack path | Evidence / fix | Status |
| --- | --- | --- | --- | --- |
| SEC-001 | **Critical** | The documented one-run argv override was recorded with the unchanged config digest. An agent could run a trivially successful override instead of the configured tests/build and then satisfy the positive claim, defeating the product's core guarantee. | `src/execution/runner.ts:69-71,192` now derives and validates an effective config containing the actual argv; any override has a different digest and gates as `CONFIG_CHANGED` / `STALE`. `src/cli.ts:73` also correctly strips the `--` delimiter. E2E regression: `test/e2e/cli.test.ts`. | **Fixed** |
| SEC-002 | **High** | A committed `.attesthook`, `.claude`, `.codex`, `receipts`, or `metrics` directory symlink could redirect config/hook/receipt writes outside the repository. The retention walk could delete old files through a nested state symlink. | `src/lib/safe-path.ts`, `src/commands/context.ts:25`, init/config/hook/storage callers now require repository-relative paths and reject every existing symlink component. Receipt, metrics, and GC descendants revalidate their own paths. Security regressions cover absolute/traversal state, hook symlink, and nested GC symlink. | **Fixed** |
| SEC-003 | **High** | Directory artifacts accumulated every file in memory before enforcing the 100 MiB total. Up to 10,000 files × 50 MiB could exhaust the process/host; a file could also grow after `lstat` and bypass the intended pre-read bound. | `src/execution/artifacts.ts:77-143` opens files with `O_NOFOLLOW`, checks descriptor size, streams 64 KiB chunks, detects size change, and enforces per-file/per-directory/per-run totals before retaining data. Symlinks inside or outside the repository are rejected. | **Fixed** |
| SEC-004 | Medium | Config, hook, package, claim, receipt, metrics, and receipt-directory reads used unbounded `readFile` or an unbounded file count. A malicious/corrupt repository could force excessive allocation before a size check. | `src/lib/io.ts:5-56` performs no-follow, descriptor-backed bounded reads. Callers use explicit 16 KiB–16 MiB caps. `src/storage/receipts.ts:9-10,39-112` caps layout depth, 2,048 files, and 32 MiB total. | **Fixed** |
| SEC-005 | Medium | Using a verification Action from `pull_request_target` can combine privileged base-repository context with untrusted PR content/commands. Downstream users could mistake a “no secrets required” claim for permission to run it in a privileged job. | `action/main.ts:7-12` refuses `pull_request_target`; Action smoke asserts refusal. README/SECURITY require an isolated `pull_request` job with `contents: read`, no secrets, no OIDC, and no write token. Repository workflows never use `pull_request_target`. | **Fixed** |
| SEC-006 | Low | Duplicate pre-existing attesthook commands in a vendor hook file were silently accepted, creating ambiguous multiple delivery/retry behavior. | `src/init/merge-hooks.ts:71-78,107-114` rejects duplicate attesthook commands while preserving unrelated hooks; integration regression added. | **Fixed** |
| SEC-007 | Low | An atomic-write rename failure could leave a private temporary file behind. | `src/storage/atomic-write.ts:31-38` removes the exact random temporary file on rename failure without masking the original error. | **Fixed** |
| SEC-008 | Low / quality | The CLI passed the literal `--` delimiter as argv[0], producing `spawn -- ENOENT` instead of running the documented override. | `src/cli.ts:73` strips the delimiter; SEC-001 E2E covers the corrected path and its fail-closed evidence semantics. | **Fixed** |
| SEC-009 | Low / quality | A child that caught SIGINT and exited 0 could have produced a passing receipt because only the child's final signal was checked. | `src/execution/runner.ts:80,115,153,167` records local interruption and forces failed/SIGINT evidence even if the child translates the signal to exit 0. | **Fixed** |

## Attack-path verification

- **Command injection:** every Git/claim command uses `spawn(..., shell: false)`. A regression passes shell metacharacters as a would-be executable and confirms no marker file is created.
- **Claim-command substitution:** the Action executes only config argv; forged receipt argv does not execute. Runtime override argv changes the effective config digest and cannot verify the checked-in claim.
- **Path traversal and symlinks:** absolute/traversal state and artifact paths, state/hook/receipt symlink components, and artifact symlinks are rejected before mutation/hash/GC.
- **Artifact TOCTOU/resource limits:** hashing uses no-follow file descriptors, descriptor sizes, streaming reads, change detection, 50 MiB/file, 100 MiB total, 10,000 entries, and 32 artifact caps.
- **Receipt tamper:** strict schema, canonical digest, derived result/exit/tree invariants, duplicate receipt ID rejection, config/tree/freshness checks, and a field-tamper regression all fail closed.
- **Redaction:** environment-secret literals plus Bearer/Basic auth, URL userinfo, PEM, common token prefixes, and secret-like key/value forms are redacted before preview/digest. Raw output remains terminal-visible and is never persisted by attesthook.
- **Hook merge:** JSON input is bounded, object structure is validated, unrelated hooks are preserved, exact additions are byte-idempotent, duplicates/ambiguous structures refuse mutation, and Codex trust is not bypassed.
- **Untrusted PR/workflow permissions:** no `pull_request_target`; CI/security jobs are read-only, checkout credentials are not persisted, all external Actions use full 40-character SHAs, and only the protected tag release job receives `contents: write` / `id-token: write`.
- **Supply chain:** install scripts are disabled; Node dependencies and dev tools are exact-pinned with a lockfile; production licenses are MIT/BSD-3-Clause; Dependabot covers npm and Actions.

## Checklist coverage

| Class | Verdict | Notes |
| --- | --- | --- |
| Secrets | Clear | gitleaks 8.24.3: 0 commits/0 history leaks and 0 working-tree leaks across ~858 KiB; no `.env`; debug stacks require explicit opt-in |
| Auth/session | N/A | no account, password, session, OAuth, or server |
| Authorization/IDOR | N/A | no endpoint, tenant, role, or remote data store |
| Input validation | Clear after fixes | strict JSON Schemas/unknown-field refusal; byte/count/depth/path/argv caps; shell-free spawn |
| XSS/CSRF/SSRF | N/A | no browser/web server and no product URL fetch |
| CORS/CSP/headers | N/A | no HTTP response surface |
| Rate limiting/cost abuse | N/A | local process only; size/time/count caps provide local resource bounds |
| Dependencies/supply chain | Clear | `pnpm audit --prod` and full `pnpm audit`: no known vulnerabilities; exact pins; no lifecycle scripts; full-SHA Actions |
| Privacy/logging | Clear with documented limitation | no telemetry/upload/session ID retention; capped/redacted previews; raw terminal output remains visible by design |
| Payments/webhooks | N/A | no payments or webhooks |
| File upload | N/A | no network upload; local artifact hashing reviewed under path/resource controls |
| AI-specific | Clear for scoped boundary | no model/prompt execution; agent output is untrusted strict-delimited JSON; arbitrary prose is never labeled verified |
| Browser automation | N/A | none |

## Residual risks and deadlines

| Risk | Severity | Why it remains | Required deadline / follow-up |
| --- | --- | --- | --- |
| A process with local write access can forge a receipt and recompute its unkeyed digest. | Medium, accepted v0.1 | Signatures/key custody would materially expand product scope and UX; malicious repository owner/host/collusion is explicitly outside P0. | Before claiming malicious-agent/committer resistance or before v1.0, whichever comes first: design signed/keyless receipts and a verification-root threat model. |
| A downstream workflow can still give ordinary `pull_request` test/build commands secrets or elevated environment data. | Medium, operational | Tests execute repository code; an Action cannot reliably infer every secret or effective organization permission. | Before Marketplace promotion: publish a dedicated least-privilege workflow example and verify docs; launch owner must enforce read-only/no-secret/no-OIDC job today. |
| Symlink/component checks cannot eliminate a same-host malicious process racing parent directories between validation and filesystem operations. | Low | Strong TOCTOU protection would require platform-specific directory-handle traversal; compromised/co-resident host is outside P0. | Reassess with signed receipts/expanded adversary model; do not claim hostile-host protection. |
| Redaction is pattern-based and raw child output is terminal-visible. | Low, documented | A universal secret scanner would create false assurances; attesthook has no upload path. | Keep the warning in README/SECURITY; add user-provided redaction fixtures before broad team rollout. |
| Real Claude/Codex hook delivery, macOS behavior, and caught-signal automation are not exhaustively validated. | Quality/compatibility | Only Linux and synthetic adapters were available; vendor delivery gaps are already disclosed. | Complete before compatibility claims beyond the current explicit limitations; track in v0.2 roadmap. |

## Reproducible verification snapshot

```text
corepack pnpm test
PASS — 6 files, 31 tests; includes override, command injection, symlink/GC, oversize, tamper, hook merge, and E2E regressions

corepack pnpm benchmark
PASS — 100 synthetic fixtures; recall 1.00, false-block 0, stale detection 1.00, mismatches 0

corepack pnpm test:action
PASS — checked-in config rerun verified; forged receipt argv not executed; pull_request_target refused

corepack pnpm audit --prod
PASS — no known vulnerabilities

corepack pnpm audit
PASS — no known vulnerabilities including development dependencies

gitleaks git . --no-banner --redact --verbose
PASS — 0 commits scanned, no leaks (the repository has no commit history yet)

gitleaks dir . --no-banner --redact --verbose --max-decode-depth=2
PASS — ~858 KiB scanned, no leaks
```

The full final build/test/pack commands and latest artifact sizes are repeated in `launch/repo-audit.md` and the Gate C handoff. Because the history is currently empty, **rerun full-history gitleaks after the initial commit and before the first public push**.

## Gate C security decision

All discovered Critical and High findings are fixed and regressed. **Remaining Critical: 0. Remaining High: 0.** The formal security gate passes; this does not authorize a push, npm publication, GitHub release, or social post.
