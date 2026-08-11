# Security policy

## Supported versions

| Version                      | Supported |
| ---------------------------- | --------- |
| 0.1.x                        | Yes       |
| Earlier/unreleased snapshots | No        |

Until 1.0, security fixes are released on the latest minor line only.

## Report a vulnerability privately

Use GitHub's **Report a vulnerability** form in the repository Security tab. Do not open a public issue, discussion, or pull request before coordinated disclosure.

Include the affected version and platform, the trust boundary crossed, minimal reproduction steps, impact, and any suggested mitigation. Never include live secrets or third-party data. If private vulnerability reporting is not yet enabled, contact the maintainer through their verified GitHub profile and ask for a private channel without sharing exploit details.

We aim to acknowledge a report within 3 business days, provide an initial assessment within 7 business days, and coordinate a fix and disclosure timeline based on severity. These are response targets, not a bug-bounty promise.

## Threat boundary

attesthook protects an honest user from stale, failed, missing, or mismatched execution evidence. It limits stored output, rejects unsafe artifact paths, and refuses to execute receipt-provided commands in CI.

The v0.1 model does not protect against a malicious repository owner, a compromised host or Git binary/object database, a colluding agent and user, terminal-visible secret output, or cryptographic receipt forgery. Receipts have tamper-evident digests but no signature. attesthook does not prove code quality, test adequacy, deployment, or security.

Dependencies are exact-pinned, install scripts are disabled, CI Actions are full-SHA-pinned, and release publication uses npm provenance. The bundled Action refuses `pull_request_target`; use it only in an isolated `pull_request` job with read-only permission, no OIDC, and no secrets because configured tests execute repository code. See `docs/security-review.md` for the dated launch review.
