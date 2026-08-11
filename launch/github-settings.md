# GitHub repository settings checklist

These are manual owner actions. They were not applied because this repository has no public remote and publication requires explicit user approval.

## Metadata

- **Repository:** `attesthook/attesthook` (confirm final owner before release)
- **Description (112 characters):** `Local CLI that binds coding-agent test/build claims to execution receipts and the exact Git working tree.`
- **Website:** leave blank until a real documentation or product URL exists
- **Topics (10):** `ai-agents`, `cli`, `developer-tools`, `testing`, `verification`, `git`, `github-actions`, `claude-code`, `codex`, `typescript`
- **Social preview:** upload `assets/social-preview.png` (1280×640)
- Enable Issues, Discussions, and Private vulnerability reporting.
- Disable Wikis and Projects unless someone will actively maintain them.

## Branch and Actions protection

- Set `main` as the default branch.
- Protect `main`: require pull requests, one approval, conversation resolution, and the CI / CodeQL / Security checks after their exact check names are known.
- Disallow force pushes and branch deletion.
- Set workflow token default to read-only; allow write only in the release job as committed.
- Enable **Require actions to be pinned to a full-length commit SHA** if the organization plan/settings expose it.
- Allow GitHub-authored actions plus `gitleaks/gitleaks-action`; review Dependabot SHA updates before merge.
- Create an `npm` environment with required maintainer approval and restrict it to version tags.
- Configure npm trusted publishing for `attesthook` and this repository/release workflow; do not add a long-lived npm token.
- Enable release immutability before creating v0.1.0.

## Launch-day community setup

- Create the six genuine newcomer issues in `launch/good-first-issues.md`; remove any that became obsolete.
- Pin a launch-feedback Discussion or issue.
- Turn on maintainer notifications and assign an owner for a same-day first response.
- Upload `docs/release-notes-v0.1.0.md` as the v0.1.0 release body after final verification.
