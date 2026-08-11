# Pre-launch repository audit

- Audit date: 2026-08-11 (Asia/Tokyo)
- Mode: existing-repository audit
- Product: `attesthook` 0.1.0, Node.js/TypeScript CLI and bundled GitHub Action
- Auditor verdict: **PASS / SHIP-READY AT GATE C**
- Publication state: intentionally private/local; no remote, push, npm publish, release, or social post was created

## Context and assumptions

- Audience: global English-speaking engineers who use coding agents daily on macOS or Linux.
- First value: run a bundled, local-only false-claim demo; no account, credential, or repository mutation.
- Distribution: GitHub, npm, Show HN, Product Hunt, selected developer communities, X, and LinkedIn.
- Commercial model: not claimed in repository copy; external demand and willingness-to-pay validation remain unrun.
- `venture-context.yaml` is absent. `docs/THESIS.md`, `docs/SPEC.md`, and `docs/qa-report.md` are the governing context.

## Time-to-value and package evidence

The public README command is `npx --yes attesthook@0.1.0 demo`. The name was confirmed unoccupied (`npm view attesthook` returned registry 404 on 2026-08-11), but the package was not published because Gate C forbids publication without user approval.

The exact release-candidate tarball was substituted for the registry specifier in a clean temporary directory:

```sh
corepack pnpm pack --pack-destination artifacts/validation
attesthook_verify_dir=$(mktemp -d /tmp/attesthook-final-XXXXXX)
cd "$attesthook_verify_dir"
/usr/bin/time -f 'QUICKSTART_SECONDS=%e' \
  npm exec --yes \
  --package=/home/blackleg/ws/oss/attesthook/artifacts/validation/attesthook-0.1.0.tgz \
  -- attesthook --format json demo
```

- Result: PASS; strict demo JSON parsed and verdict was `FAILED`, the expected safe block.
- Measured first value: **1.87 seconds** on Node.js 22.23.1/npm in the local Linux environment.
- Tarball: 115,211 bytes; SHA-256 `76555d66c950177a4bcced05dd07f4ae13b0700af864a33cf9a1a16727f27381`; contains CLI JS/types/source maps, schemas, root Action metadata, bundled Action, README, LICENSE, and package metadata.
- Registry caveat: the literal public command must be rerun after npm publication and before distribution. A registry 404 is a launch-day stop condition.

## Blockers checklist

| Requirement                                                      | Result                       | Evidence                                                                                                                                                                      |
| ---------------------------------------------------------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| README first screen has one-line value, demo, and quickstart     | PASS                         | `README.md`; value proposition precedes badges and `assets/demo.gif`                                                                                                          |
| Clean quickstart is at most 60 seconds with no undocumented step | PASS for release candidate   | 1.87-second isolated tarball test above; public registry rerun is a Gate C owner action                                                                                       |
| Demo shows real value in under 10 seconds / 5 MiB                | PASS                         | `assets/demo.gif`: 960×540, 3 frames, 7.2-second loop, 29,732 bytes; frames reproduce the bundled deterministic demo output                                                   |
| License present and consistent                                   | PASS                         | MIT in `LICENSE` and `package.json`                                                                                                                                           |
| Full-history gitleaks clean                                      | PASS                         | `gitleaks git .`: 0 commits/0 leaks; `gitleaks dir .`: ~858 KiB/0 leaks. There is no commit history yet, so rerun after the initial commit and before first push              |
| No personal/internal data in publishable content                 | PASS                         | targeted string sweep and gitleaks directory scan found none; demo-only identities use `attesthook.dev`                                                                       |
| CI definition is complete and local equivalent is green          | PASS for repository artifact | Node 22/24 matrix, format/lint/typecheck/build/test/benchmark/smokes/audit/pack; full-SHA-pinned Actions. Hosted green status requires first push and is a Gate C owner check |
| Repository description prepared                                  | PASS                         | 112-character searchable description in `launch/github-settings.md`                                                                                                           |
| Formal defensive review required                                 | PASS                         | `docs/security-review.md`: all discovered Critical/High findings fixed and regressed; 0 Critical/High remain                                                                  |
| Explicit approval for public publication                         | HELD BY DESIGN               | User requested drafts and preparation only; publication remains a manual Gate C decision                                                                                      |

## Strong checklist

| Item                          | Result           | Evidence / owner action                                                                                              |
| ----------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------- |
| 5–10 topics                   | PREPARED         | 10 recommended topics in `launch/github-settings.md`; owner applies after remote creation                            |
| Social preview                | PASS asset       | `assets/social-preview.png`, 1280×640, 76,241 bytes; owner uploads in GitHub settings                                |
| Contributor setup             | PASS             | `CONTRIBUTING.md` includes the tested development and verification commands                                          |
| Issue and PR templates        | PASS             | bug/feature forms, routing config, and PR checklist under `.github/`                                                 |
| Private security route        | PASS artifact    | `SECURITY.md` routes to GitHub private vulnerability reporting; owner must enable the feature                        |
| 5–10 genuine newcomer issues  | PREPARED         | six scoped drafts in `launch/good-first-issues.md`; create only if still useful after publication                    |
| Release automation            | PASS artifact    | tag workflow verifies, packs, publishes with npm OIDC provenance, then creates a GitHub release                      |
| Versioned first release notes | PREPARED         | `docs/release-notes-v0.1.0.md`; no release was created                                                               |
| Honest comparison             | PASS             | README compares manual transcript review, GitHub Actions CI, and attesthook without superiority claims outside scope |
| Reproducible numbers          | PASS             | synthetic corpus is explicitly labeled; commands/environment/evidence are in `docs/qa-report.md`                     |
| Config documentation          | PASS             | `docs/configuration.md` plus strict shipped JSON schemas                                                             |
| Roadmap                       | PASS             | README roadmap reflects real validation and platform gaps                                                            |
| Discussions                   | PREPARED         | owner enablement and pinned-feedback step in `launch/github-settings.md`                                             |
| Funding                       | INTENTIONAL SKIP | no sponsorship plan or funding destination was provided; an empty funding surface would mislead                      |

## CI, release, and supply-chain controls

- PR workflows use `pull_request`, never `pull_request_target`; untrusted code receives read-only contents permission and no secrets/OIDC/write token.
- Checkout credentials are not persisted. Third-party Actions are pinned to full 40-character commit SHAs.
- Lockfile and production dependencies are exact-pinned; lifecycle scripts are disabled by `.npmrc`.
- Dependabot covers npm and GitHub Actions weekly.
- Release publication is isolated in the protected `npm` environment, requires tag/package-version equality, and uses OIDC provenance rather than a long-lived npm token.
- The repository owner must enable release immutability, Actions SHA policy, branch protection, private vulnerability reporting, and npm trusted publishing.

## Day-of external checks (must all pass before any distribution)

- [ ] User confirms final GitHub owner/name and authorizes public push.
- [ ] Initial history scan: `gitleaks git . --redact --verbose` returns zero leaks.
- [ ] GitHub-hosted CI, Security, and CodeQL checks are green on `main`.
- [ ] Description, topics, social preview, Discussions, and private vulnerability reporting are applied.
- [ ] Branch protection and read-only default workflow token are enabled.
- [ ] npm package name is still available; trusted publisher and protected `npm` environment are configured.
- [ ] v0.1.0 tag is created only from the reviewed green commit; npm and GitHub release contents are inspected.
- [ ] `npx --yes attesthook@0.1.0 demo` succeeds from an empty directory in at most 60 seconds.
- [ ] Six newcomer issues are still valid before creating them; pin one feedback thread.
- [ ] Maintainer notifications are enabled and a launch-day response owner is available.

## Final repository-standard verdict

**PASS / SHIP-READY AT GATE C.** The repository artifact meets the pre-launch bar, the formal security review reports zero open Critical/High findings, and `docs/LAUNCH.md` contains the launch assets and manual runbook. External surfaces that cannot exist before publication are prepared as explicit owner actions, not misreported as completed. Any new High or Critical finding revokes this verdict until fixed and fully regressed.
