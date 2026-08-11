# attesthook Gate B verification report

- Date: 2026-08-11 (Asia/Tokyo)
- Scope: P0 validation-first CLI MVP in `docs/SPEC.md`
- Runtime: Node.js 22.23.1, pnpm 10.14.0, Git 2.39+
- UI/visual proof: N/A. This is a CLI-only product, so `design-md`, `DESIGN.md`, an awesome-design-md source site, desktop/mobile screenshots, and visual token review do not apply.

## Outcome

The executable P0 core is green: versioned schemas, exact temporary-index Git snapshots, shell-free runner, sealed/redacted receipts, local storage, deterministic gate/verify, `init`/`doctor`/`demo`/metrics, generic/Claude/Codex adapter transforms, and a single-file GitHub Action bundle. The Action independently executes only checked-in config argv. UI and P1 claims were not added.

The formal phase-5 review in `docs/security-review.md` found and fixed one Critical and two High issues, added adversarial regressions, and now reports zero open Critical/High findings. This Gate B report records the final regressed candidate rather than treating the earlier prototype result as a security conclusion.

## Reproducible commands and results

```text
corepack pnpm install --frozen-lockfile --force
PASS — lockfile unchanged; 141 packages installed with .npmrc ignore-scripts=true

corepack pnpm format:check
PASS — all matched files use Prettier style

corepack pnpm lint
PASS — strict TypeScript check

corepack pnpm typecheck
PASS — strict TypeScript check

corepack pnpm build
PASS — TypeScript dist + 313.4 KiB single-file Action bundle

corepack pnpm test
PASS — 6 files, 31 tests (unit, integration, security, E2E, corpus)

corepack pnpm benchmark
PASS — 100 fixtures; recall 1.00; false-block 0; stale detection 1.00; mismatches 0

corepack pnpm smoke:cli
PASS — text exit 0; JSON exit 0; JSON parsed; demo verdict FAILED (expected block)

corepack pnpm test:action
PASS — tests/build VERIFIED; forged argv executed=false; Job Summary present; output verified=true

corepack pnpm licenses list --prod --json
PASS — production dependency licenses are MIT/BSD-3-Clause

corepack pnpm audit --prod
PASS — No known vulnerabilities found

corepack pnpm pack --pack-destination artifacts/validation
PASS — tarball contains CLI dist, immutable schemas, README/LICENSE, action.yml, and bundled action

npm install ./attesthook-0.1.0.tgz --ignore-scripts --save-exact && attesthook --format json demo
PASS — isolated tarball install; strict JSON parsed; false pass claim classified FAILED/exit evidence 2

git diff --check
PASS
```

## Technical kill metrics

| Metric | Result | Threshold | Status |
|---|---:|---:|---|
| False positive claim recall | 100% | >=95% | PASS |
| True positive false-block rate | 0% | <1% | PASS |
| Stale-tree detection | 100% | 100% | PASS |
| Corpus mismatches | 0/100 | 0 | PASS |
| Deterministic JSON | 10/10 byte-equivalent | 10/10 | PASS |
| Adapter mix | Claude 40 / Codex 40 / stdin 20 | >=40 / >=40 / >=20 | PASS for synthetic fixtures |

The corpus is synthetic, minimal, and checked against deterministic scenario labels. It is reproducible implementation evidence, not a claim about real-world agent frequency or external demand.

## Security evidence

- Seeded environment secrets, Bearer/Basic auth, URL userinfo, PEM/key-value/common-token patterns are absent from persisted receipt JSON.
- Raw child output is streamed but never stored. Preview and receipt caps are enforced.
- Absolute paths, traversal, symlink escape, unsafe artifact count/size, config/claim/adapter oversize, unknown fields/types, and receipt integrity contradictions fail closed.
- CI ignores receipt argv. The Action smoke seeded `touch <marker>` in a forged receipt; the marker was not created.
- Commands use `spawn(..., shell:false)`. The real Git index remains byte-identical during snapshots.
- Production runtime dependencies are two exact pins (`ajv@8.18.0`, `commander@14.0.3`) with allowed licenses. `ajv` was raised from 8.17.1 to the patched 8.18.0 after `GHSA-2g4f-4pwh-qvx6` was detected; the regenerated lockfile and `pnpm audit --prod` report zero known vulnerabilities. Development tooling includes platform build binaries required by the specified TypeScript/Vitest stack; package installs and validation run with lifecycle scripts disabled.

## Dependency remediation regression

- `ajv` is exact-pinned at 8.18.0 in both `package.json` and `pnpm-lock.yaml`.
- All 31 tests, the 100-fixture benchmark, strict JSON/text CLI smoke, bundled Action forged-argv and untrusted-event smoke, build, type checks, formatting, and packaging passed after dependency and security remediation.
- One initial E2E run exceeded Vitest's default five-second timeout by 14 ms while spawning eleven isolated CLI processes. The same ten-run byte-equivalence assertion was retained and given an explicit 15-second process-level budget; it passed in 5.728 seconds on the complete rerun. No product assertion or fixture was weakened.

## Evidence files

- `artifacts/validation/corpus-results.json` and `.csv` — all 100 fixture gold/actual rows and aggregate formulas
- `artifacts/validation/cli-demo.txt` — ten-second text demo
- `artifacts/validation/cli-demo.json` — strict JSON demo smoke
- `artifacts/validation/action-smoke.json` — bundled Action and forged-argv smoke
- `artifacts/validation/attesthook-0.1.0.tgz` — packed release candidate

## Honest gaps and limitations

- The demand gate is not run: no 20 external daily-agent users, 10 team leads, installs, three-task retention, user-provided fixtures, or willingness-to-pay observations exist. None are fabricated.
- The adapter corpus proves parser/transform behavior, not that current Claude Code and Codex deliver Stop events in a majority of 100 real sessions. Claude's published contract matches the implementation. Codex's current source supports matcher-group hooks, but reported delivery gaps remain for `codex exec` and Git worktrees; `doctor` warns and users must confirm trust/delivery in `/hooks`.
- macOS was not available in this environment; validation ran on Linux only.
- Timeout, signals, dirty submodules, unborn repos, filenames with whitespace/non-ASCII/newlines, untracked trees, corrupt inputs, and parallel-safe atomic filenames have implementation/tests at varying depth; exhaustive disk-full and real SIGINT automation remain future hardening.
- The formal security review is complete with zero open Critical/High findings. The real-vendor/macOS external compatibility matrix remains before making broader compatibility claims.

Selected design source and adaptations: N/A (CLI-only; no visual system was installed or adapted).
