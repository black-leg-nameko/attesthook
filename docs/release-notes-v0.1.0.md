# attesthook v0.1.0 release notes

The first public release provides the validation-first CLI wedge: bind a structured `tests` or `build` claim to a fresh execution receipt and the exact Git working tree.

## Included

- Local-only `init`, `run`, `gate`, `verify`, `doctor`, `demo`, adapter, CI, and metrics commands.
- Versioned strict schemas for config, claims, receipts, and generic adapter events.
- Claude Code, Codex, and generic stdin structural hook adapters.
- Shell-free execution, temporary-index Git snapshots, capped/redacted receipts, artifact boundary checks, and deterministic verdicts.
- A bundled Node.js GitHub Action that reruns checked-in config rather than trusting local receipts.
- A reproducible synthetic 100-fixture benchmark and security regression suite.

## Known limitations

- External validation with 20 daily-agent users has not run.
- Real-vendor session-hook delivery has not been measured across 100 sessions. Codex project hook delivery requires user trust and has reported gaps in some execution/worktree modes.
- Validation ran on Linux; macOS has not been tested in this environment. Windows is unsupported.
- Receipts are digested but unsigned and do not protect against a malicious repository owner or compromised host.

See [`docs/qa-report.md`](qa-report.md) for commands and reproducible evidence.
