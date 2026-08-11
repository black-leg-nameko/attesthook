# attesthook

**Stop coding agents from claiming “tests pass” without a matching exit code and exact Git tree.**

[![CI](https://github.com/black-leg-nameko/attesthook/actions/workflows/ci.yml/badge.svg)](https://github.com/black-leg-nameko/attesthook/actions/workflows/ci.yml)
[![Security](https://github.com/black-leg-nameko/attesthook/actions/workflows/security.yml/badge.svg)](https://github.com/black-leg-nameko/attesthook/actions/workflows/security.yml)
[![MIT License](https://img.shields.io/badge/license-MIT-0b7285.svg)](LICENSE)

![attesthook blocks a false passing-test claim using its failed execution receipt](assets/demo.gif)

## Quickstart

Requires Node.js 22+ and Git 2.39+ on macOS or Linux. The first command runs a safe bundled demo and does not change your repository.

```sh
npx --yes attesthook@0.1.0 demo
```

Then add attesthook to a Git repository and record real evidence:

```sh
cd your-git-repository
npx --yes attesthook@0.1.0 init --adapter claude-code --yes
npx attesthook run tests
```

Use `--adapter codex` for Codex or `--adapter stdin` for the vendor-neutral protocol. Review every generated file before committing it. Codex project hooks require explicit trust and have known delivery gaps in some modes; `attesthook doctor` reports the integration boundary.

## What it proves

An agent's positive claim is accepted only when it names a fresh receipt whose command succeeded without changing the tree, and whose start tree, end tree, and current working tree are identical.

```text
ATTESTHOOK_CLAIM_BEGIN
{"schemaVersion":"attesthook.claim/v1","claims":[{"type":"tests","result":"passed","receiptId":"01K2ABCDEF0123456789XYZ123"}]}
ATTESTHOOK_CLAIM_END
```

```sh
attesthook gate --stdin < final-message.txt
attesthook verify
attesthook doctor
attesthook metrics export --since 7d
```

Arbitrary prose such as “all tests pass” has no marker, returns `NO_CLAIMS`, and is never labeled verified.

## Why not rely on the transcript or CI?

| Approach                | Before CI | Exact dirty/untracked tree   | Binds the agent's claim               | Account/network required |
| ----------------------- | --------- | ---------------------------- | ------------------------------------- | ------------------------ |
| Agent transcript review | Yes       | Manual                       | Manual                                | No                       |
| GitHub Actions CI       | No        | No; checks the pushed commit | No                                    | Yes                      |
| **attesthook**          | **Yes**   | **Yes**                      | **Yes, structured and deterministic** | **No**                   |

attesthook complements CI. Its GitHub Action reruns checked-in commands rather than trusting local receipts.

## GitHub Action

The Action independently reruns only argv from the reviewed `.attesthook/config.json`. It never runs command data from a receipt.

```yaml
permissions:
  contents: read

steps:
  - uses: actions/checkout@d23441a48e516b6c34aea4fa41551a30e30af803 # v6
    with:
      persist-credentials: false
  - uses: black-leg-nameko/attesthook@v1
    with:
      claims: tests,build
```

Run the Action in an isolated `pull_request` job with no secrets, OIDC, or write permission; test/build commands execute repository code. The Action refuses `pull_request_target`. Each required claim must be `VERIFIED` at the checkout tree.

## Security and privacy

- Commands use `spawn` with `shell: false`; shell behavior must be explicit, for example `["sh", "-lc", "..."]`.
- The real Git index is never changed. A temporary index snapshots tracked, staged, unstaged, deleted, and non-ignored untracked content.
- Raw child output streams to your terminal and is not stored. Only a capped, redacted preview and digest enter a receipt.
- Artifact paths must be repository-relative. Absolute paths, `..`, path escape, and symlinks are rejected.
- Receipts and metrics are private local state, atomically written, capped at 64 KiB, and retained for at most seven days. `ATTESTHOOK_METRICS=0` disables local metrics.
- Telemetry and network upload do not exist.

The redactor is defense in depth, not a secret scanner. Child output still appears in the terminal. Receipts are digested, not signed: a malicious repository owner, compromised host, colluding agent/user, or modified Git object database is outside the v0.1 threat model. Dirty submodules are rejected; Windows native support and ignored generated output attestation are not included. attesthook proves command/tree binding—not code quality, security, deployment, or cryptographic non-repudiation. See [SECURITY.md](SECURITY.md) for the full threat boundary and private reporting path.

## Documentation

- [Configuration and protocols](docs/configuration.md)
- [Reproducible Gate B evidence and known gaps](docs/qa-report.md)
- [Product specification](docs/SPEC.md)
- [Security policy](SECURITY.md)

The 100-fixture corpus is synthetic, minimal, and redacted. It validates deterministic implementation behavior; it is not external demand evidence or a measurement of real vendor hook-delivery frequency. No external 20-user validation, real-vendor 100-session delivery study, or macOS test has been completed yet.

## Roadmap

- Validate hook delivery with real Claude Code and Codex sessions, including worktrees and `codex exec`.
- Run the external demand gate with 20 daily-agent users and publish retention results.
- Add macOS CI and user-provided edge-case fixtures.
- Evaluate signed receipts only after the local claim-to-tree wedge is validated.

Scope and prioritization live in [GitHub issues](https://github.com/black-leg-nameko/attesthook/issues). Launch-ready newcomer tasks are drafted in [`launch/good-first-issues.md`](launch/good-first-issues.md).

## Development

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm format:check
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm build
corepack pnpm test
corepack pnpm benchmark
corepack pnpm smoke:cli
corepack pnpm test:action
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, test scope, and contribution boundaries. Please report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © 2026 attesthook contributors.
