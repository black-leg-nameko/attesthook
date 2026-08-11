# Contributing to attesthook

Thanks for helping make agent evidence safer and easier to inspect. Small, focused pull requests with tests are the easiest to review.

## Development setup

You need Node.js 22+, Corepack, pnpm 10.14.0, and Git 2.39+ on macOS or Linux.

```sh
git clone https://github.com/black-leg-nameko/attesthook.git
cd attesthook
corepack pnpm install --frozen-lockfile
corepack pnpm build
corepack pnpm test
```

Install scripts are disabled by the repository's `.npmrc`. Do not enable them to make a change work.

## Before opening a pull request

```sh
corepack pnpm format:check
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm build
corepack pnpm test
corepack pnpm benchmark
corepack pnpm smoke:cli
corepack pnpm test:action
corepack pnpm audit --prod
```

If you change `action/main.ts` or code it imports, commit the regenerated `action/dist/index.js` from `pnpm build`. If you change a schema, include compatibility tests and explain the versioning impact.

## Pull request expectations

- Open an issue first for protocol changes, new claim types, security boundaries, or vendor integrations.
- Keep the decision path deterministic. Do not add an LLM, remote API, telemetry, or natural-language claim inference to the verification path.
- Add regression coverage for every bug fix. Security fixes should include a test that fails before the fix.
- Do not include real credentials, private transcripts, customer names, or proprietary repositories in fixtures.
- Document user-visible behavior and honest limitations.
- Keep commits focused and use a clear imperative subject.

By participating, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md). Security reports must use the private process in [SECURITY.md](SECURITY.md), not a public issue.
