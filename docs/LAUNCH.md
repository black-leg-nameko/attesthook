# attesthook launch plan

- Plan date: 2026-08-11 (Asia/Tokyo)
- Recommended launch: **Wednesday, 2026-09-02 at 00:01 PT / 07:01 UTC / 16:01 JST**
- Launch window: 2026-09-02 00:01 PT through 2026-09-04 00:01 PT
- Primary category: **TypeScript**; all-language GitHub Trending is the stretch target
- Status: **public repository created; package, release, and posts remain pending**
- Owner: `[MAINTAINER_NAME]`; response backup: `[BACKUP_NAME]`

This is an execution document, not a claim that demand has been validated. The 100-fixture corpus is synthetic implementation evidence. External 20-user validation, real Claude Code/Codex session-hook delivery testing, and macOS validation have not happened. Do not remove those limitations from launch copy.

## Launch decision

Launch only after every item in the Gate C checklist is complete. The recommended date leaves two full weeks (2026-08-17–30) to observe the volatile Trending baseline, time for hosted CI and a clean npm install, and a weekday when the maintainer can cover both the Product Hunt day and the US/EU Show HN discussion. The date and times are an operating hypothesis, not a ranking guarantee.

The launch has three proof points:

1. A safe, no-account demo blocks a false passing-test claim in under 10 seconds.
2. The mechanism is inspectable: exit code, exact Git tree, freshness, strict claim JSON, and a locally stored receipt—not another model judging prose.
3. CI independently reruns reviewed config commands and does not trust local receipt argv.

Do **not** claim that attesthook prevents a malicious local writer from forging v0.1 receipts, measures real-world agent failure frequency, supports Windows, has been tested on macOS, or has proven reliable hook delivery in real vendor sessions.

## Values the maintainer must fill

Copy these into a private launch-day worksheet. Stop if any required value is unresolved.

| Variable | Required value |
| --- | --- |
| `[GITHUB_OWNER]` | `black-leg-nameko` |
| `[REPO_URL]` | `https://github.com/black-leg-nameko/attesthook` |
| `[NPM_URL]` | `https://www.npmjs.com/package/attesthook` after publication |
| `[PH_URL]` | Scheduled/live Product Hunt URL |
| `[HN_ITEM_URL]` | Show HN item after the human submits it |
| `[MAINTAINER_NAME]` | Human maker who built the project and will answer comments |
| `[MAINTAINER_X]` | Authentic X account, or `SKIP` |
| `[MAINTAINER_LINKEDIN]` | Authentic LinkedIn profile, or `SKIP` |
| `[REDDIT_RULES_EVIDENCE]` | Official authenticated rules export or moderator approval, or `HOLD` |
| `[BACKUP_NAME]` | Person authorized to watch issues while the maintainer sleeps, or `NONE` |
| `[SECURITY_CONTACT]` | Private vulnerability-reporting route verified in GitHub |

Canonical URLs use `black-leg-nameko/attesthook`; recheck badges and Action examples after the release tag exists.

## Positioning and message guardrails

**One-line pitch:** Coding agents can claim tests or builds passed only when fresh execution evidence matches the exact Git tree.

**Audience:** backend and full-stack engineers who use coding agents daily and want a deterministic acceptance check before trusting a completion claim.

**Category:** open-source developer tool; local CLI and GitHub Action. It is adjacent to AI development, but it contains no LLM and is not an AI reviewer.

**What it is not:** a CI replacement, code-quality proof, security proof, deployment attestation, or cryptographic non-repudiation system.

Use precise terms:

- Say “synthetic 100-fixture regression corpus,” not “100 real sessions.”
- Say “tested on Linux,” not “macOS/Linux validated.” The intended runtime includes macOS, but it is untested.
- Say “Claude Code and Codex adapter implementations,” not “proven vendor integrations.”
- Say “no network telemetry in the product,” not “zero possible data exposure”; child output is terminal-visible.
- Say “binds a claim to execution evidence,” not “proves the code is correct.”

## Launch assets

| Asset | Source | Ready check |
| --- | --- | --- |
| Demo GIF | `assets/demo.gif` | 960×540, 7.2 seconds, 29,732 bytes; deterministic bundled demo |
| Social preview | `assets/social-preview.png` | 1280×640, 76,241 bytes; upload to GitHub |
| Reproducible renderer | `scripts/render-launch-assets.sh` | Rerun and review if wording/output changes |
| Repository audit | `launch/repo-audit.md` | Must still say PASS after the final candidate |
| Security review | `docs/security-review.md` | Must show 0 open Critical/High |
| QA evidence | `docs/qa-report.md` | Synthetic/Linux limitations remain visible |
| Release notes | `docs/release-notes-v0.1.0.md` | Match the published tag/package |

For Product Hunt, create at least two 1270×760 gallery frames from the same truthful demo narrative: (1) false claim and `EXIT 2` block, (2) exact-tree receipt plus independent CI rerun. The current GIF and social preview are repository-ready, but the Product Hunt gallery sizes remain an owner design task. Do not fabricate a dashboard or external-user quote.

## Channel sequence: one honest 48-hour window

All times below are for Wednesday, 2026-09-02 unless noted. September Pacific time is PDT (UTC−7); the Product Hunt documentation uses “PST,” so verify the scheduler’s displayed zone before confirming.

| Time | Channel/action | Why this order | Owner |
| --- | --- | --- | --- |
| 00:01 PT / 07:01 UTC / 16:01 JST | Product Hunt goes live | Uses the full Product Hunt day; official scheduling supports 12:01 AM Pacific | `[MAINTAINER_NAME]` |
| 00:05–01:00 PT | Human-written maker comment and live replies | Give visitors mechanism, setup, and limitations; no vote request | `[MAINTAINER_NAME]` |
| 05:30 PT / 12:30 UTC / 21:30 JST | Human submits Show HN | US morning with EU afternoon and live maker coverage; timing is an inference, not an HN rule | `[MAINTAINER_NAME]` |
| 05:35 PT | Human-written technical first comment | Put reproducibility and known gaps in the thread | `[MAINTAINER_NAME]` |
| 06:00 PT | X launch post with GIF | Reach existing relevant followers after the product and discussion are live | `[MAINTAINER_NAME]` |
| 07:00 PT | LinkedIn post | Professional context; do not copy the X wording verbatim | `[MAINTAINER_NAME]` |
| 08:00, 12:00, 17:00 PT | Response and metrics checkpoints | Answer substance, check failures, record—not game—organic conversion | owner + backup |
| Thu 08:00 PT | Reddit, **conditional HOLD** | Only one verified, relevant community; otherwise skip entirely | `[MAINTAINER_NAME]` |
| Thu 12:00 PT | 36-hour status/FAQ update if useful | Share an actual fix, finding, or FAQ; never a vote reminder | `[MAINTAINER_NAME]` |
| Fri 00:01 PT | Close 48-hour window | Snapshot results and start follow-up work | `[MAINTAINER_NAME]` |

Do not put the same promotional text into multiple communities at once. Each post must fit its audience and point to something they can try. Cross-channel concentration means coordinated availability and a shared release—not coordinated voting.

## Product Hunt package

### Listing fields

- **Name:** `attesthook`
- **Recommended tagline (49 characters):** `Evidence before your coding agent says tests pass`
- Alternative A (47): `Execution receipts for coding-agent test claims`
- Alternative B (46): `Bind coding-agent claims to the exact Git tree`
- **Description (244 characters):** `attesthook is a local-only CLI that lets coding agents claim tests or builds passed only when a fresh execution receipt matches the exact Git working tree. No LLM, account, telemetry, or remote API. Its GitHub Action reruns checked-in commands.`
- **Primary link:** `https://github.com/black-leg-nameko/attesthook`
- **Pricing:** Free, open source
- **Thumbnail:** derive a legible 240×240 mark from the terminal motif; keep it under 3 MB
- **Gallery:** at least two 1270×760 truthful frames plus the demo GIF if accepted
- **Topics:** select only currently available, accurate topics such as Developer Tools and Open Source; verify the live taxonomy instead of inventing a category

The recommended tagline wins because it starts with the user benefit and the observable failure mode. Alternative A is more precise but makes “receipt” do too much explanatory work. Alternative B explains the differentiator but not the immediate pain.

### Maker-comment fact sheet — human rewrite required

Product Hunt’s current commenting guidelines prohibit AI-generated comments. **Do not paste the text below as a comment.** The maker must compose the comment personally from these facts, in their own order and voice:

- I built attesthook after seeing a recurring acceptance problem: a coding agent’s summary can disagree with the command result it just observed.
- It does not ask another model. `attesthook run tests` records bounded/redacted evidence and the exact Git working tree; a structured positive claim must match a fresh passing receipt.
- Try `npx --yes attesthook@0.1.0 demo`; it uses a temporary repository and intentionally exits the demo test with code 2.
- The GitHub Action independently reruns reviewed config commands and refuses `pull_request_target`.
- The 100-fixture corpus is synthetic. I have not yet completed the 20-user demand test, real-vendor session-hook study, or macOS validation.
- I especially want feedback on whether a structured claim is acceptable friction and which agent workflow should be validated first.

The human should disclose their role, answer technical questions directly, and update the comment if a release issue changes the safe quickstart.

### Product Hunt FAQ source answers

- **Does it replace CI?** No. It closes the local gap between an agent claim and the execution/tree that produced it; CI remains authoritative for merge policy.
- **Does it use an LLM?** No. Claims use strict JSON and verification is deterministic.
- **Does it upload logs?** No product telemetry or upload path exists. Raw child output remains visible in the user’s terminal; receipts store bounded redacted previews/digests.
- **Can receipts be forged?** A process with local write access can forge v0.1 receipts and recompute the unkeyed digest. That adversary is outside the v0.1 threat model.
- **Which agents work?** Claude Code, Codex, and vendor-neutral adapters are implemented, but real-session delivery validation is still incomplete and Codex modes have known delivery gaps.
- **Why now?** More work is being delegated to agents, but the narrow acceptance primitive—what command ran, how it exited, and against which tree—remains useful regardless of model quality.

### Product Hunt first-place thesis

There is no legitimate way to guarantee Product of the Day. The best evidence-based attempt is: launch a complete, immediately runnable product at 00:01 Pacific; show the failure and mechanism in the first gallery frames; use a clear maker story; and stay available for meaningful comments throughout the day. Product Hunt says awards use points and meaningful engagement rather than a raw-vote leaderboard. Never ask for upvotes, send mass DMs, offer incentives, or coordinate votes; those practices can reduce rank or remove the launch.

## Show HN package

### Title comparison

| Option | Title | Assessment |
| --- | --- | --- |
| **A — recommended** | `Show HN: Attesthook – bind coding-agent test claims to exit codes and Git trees` | Plain, searchable, mechanism-first; strongest technical contract |
| B | `Show HN: A local receipt gate for coding-agent test and build claims` | Accurate, but “receipt gate” is abstract before the demo |
| C | `Show HN: Stop “tests pass” claims without execution evidence` | Pain is immediate, but the imperative reads more promotional and omits the Git-tree differentiator |

Link directly to `https://github.com/black-leg-nameko/attesthook`, where readers can run the product without signup. Confirm the repository and npm package are public and working before submission.

### Submission and first-comment fact sheet — human rewrite required

HN’s current guidelines say not to post generated or AI-edited text. **The maintainer must write the submission and every HN comment themselves. Do not paste or lightly edit generated prose from this document.** Use only these factual prompts:

- What exact completion-summary mismatch led you to build this?
- Why is another model deliberately absent?
- Demonstrate `npx --yes attesthook@0.1.0 demo` and explain the intentional exit code 2.
- Explain the temporary Git index and exact working-tree binding in your own words.
- Explain why Action execution trusts only checked-in config, not receipt argv.
- State the synthetic/Linux-only evidence and untested real-hook/macOS gaps unprompted.
- Ask one technical question you genuinely want answered: Is structured claim JSON acceptable friction, or should integration happen at another boundary?

Keep the first comment factual and available for follow-ups. If a reader finds a bug, reproduce it and post the issue/fix status; do not argue about rankings.

### Show HN first-place thesis

Again, first place cannot be guaranteed. The legitimate case is stronger than a generic launch because the product is runnable without signup, the core is a deterministic systems problem, the repository exposes schemas/tests/security tradeoffs, and the maintainer can discuss exact implementation details. The recommended 05:30 PT slot is an operational hypothesis for live US/EU discussion, not an official optimum. HN explicitly forbids soliciting upvotes or comments; neither friends nor other channel audiences should be directed to vote. If discussion is weak, learn from it rather than reposting the same project.

## Reddit: conditional draft, currently HOLD

On 2026-08-11, the official Reddit endpoints for `r/commandline` and `r/opensource` rules/about data returned HTTP 403 to an unauthenticated, low-rate request with an explicit user agent. No authenticated official API/connector or moderator approval was available. Therefore rule compliance is **not verified**, and no subreddit is approved for launch.

Before posting, the human must obtain `[REDDIT_RULES_EVIDENCE]` through an authenticated official Reddit API/export or moderator response and verify:

- self-promotion/link-post rules and any contributor-ratio requirement;
- account-age/karma requirements;
- required flair and title format;
- whether a text post, direct repository link, or prior moderator approval is required;
- cross-posting/duplicate-post limits and disclosure of project affiliation.

If verified, choose **one** relevant subreddit and rewrite this conditional outline for its culture:

**Working title:** `I built a local CLI that checks a coding agent’s “tests pass” claim against the exact Git tree`

**Body outline:** disclose “I built this”; show the safe demo command and exact failure; explain deterministic receipt/tree binding; state synthetic/Linux-only/real-hook/macOS gaps; ask for technical workflow feedback; link once to `https://github.com/black-leg-nameko/attesthook`. Do not mention Product Hunt rank, ask for votes/stars, repeat the post across subreddits, or use unsolicited DMs. If rules cannot be verified by 2026-09-01 12:00 PT, set Reddit to `SKIP`; this does not block the overall launch.

## X drafts

Post manually from an authentic maintainer account. No reply bot, mass tagging, engagement exchange, duplicate reply campaign, or “like/repost to support” language.

### English launch post

> Your coding agent says tests pass. The last run exited 2.
>
> I built attesthook: a local-only CLI that binds a structured test/build claim to a fresh execution receipt and the exact Git tree. No LLM, account, telemetry, or remote API.
>
> Try the safe demo: `npx --yes attesthook@0.1.0 demo`
>
> https://github.com/black-leg-nameko/attesthook

Attach `assets/demo.gif`. Before posting, the human must confirm every statement still matches the released candidate.

### Optional English technical thread

1. Use the launch post above.
2. Explain in the maintainer’s voice: temporary Git index, start/end tree equality, exit code, freshness, and strict JSON claim.
3. Explain that CI reruns checked-in argv and that local receipts are not signed against a malicious local writer.
4. State the synthetic/Linux-only evidence, then ask which real agent workflow readers want tested first.

### Optional Japanese post — separate native post

> コーディングエージェントが「テスト成功」と報告しても、直前の実行結果は exit 2 かもしれません。
>
> attesthook は、test/build の主張を fresh な実行 receipt と exact Git tree に結びつける local-only CLI です。LLM・アカウント・telemetry・remote API は使いません。
>
> 安全なデモ: `npx --yes attesthook@0.1.0 demo`
>
> https://github.com/black-leg-nameko/attesthook

Do not publish both language versions within seconds as duplicated amplification. Use the language that matches the account’s real audience; publish the other only if it serves a distinct audience.

## LinkedIn draft

> A coding agent’s completion summary is not the same thing as execution evidence.
>
> I built attesthook, an open-source local CLI that allows a structured “tests passed” or “build passed” claim only when a fresh receipt matches the exact Git working tree. It does not use another LLM, require an account, or upload telemetry. The GitHub Action independently reruns commands from reviewed repository config.
>
> The bundled demo intentionally produces exit code 2 so the gate can show the mismatch: `npx --yes attesthook@0.1.0 demo`
>
> This is an early v0.1. The current corpus is synthetic, testing was Linux-only, and real Claude Code/Codex hook delivery plus the 20-user demand test are still open. I would value concrete feedback on whether structured completion claims fit your agent workflow.
>
> https://github.com/black-leg-nameko/attesthook

Post from the maker’s real profile. Do not ask for likes, shares, or predetermined colleague engagement. LinkedIn’s policies require authentic, relevant participation and prohibit artificial engagement and repetitive unsolicited promotion.

## Comment-response playbook

The maintainer—not automation—answers comments. Target response time is under 30 minutes during scheduled coverage, but accuracy beats speed.

| Comment | Response shape |
| --- | --- |
| “Why not just CI?” | Agree that CI remains authoritative; explain the local agent-completion gap and independent CI rerun |
| “Receipts are forgeable.” | Confirm the v0.1 limitation immediately; link SECURITY; do not claim hostile-local-writer resistance |
| “This is agent theater / unnecessary.” | Ask about their actual acceptance workflow; share the safe demo and avoid arguing from synthetic frequency |
| “Does it support my agent?” | Distinguish implemented adapter from verified real-session delivery; point to doctor and current gaps |
| “Your benchmark proves nothing.” | Agree it is an implementation regression corpus, not market/frequency evidence; invite an authorized minimal fixture |
| Bug report | Ask for OS/Node/Git/version and minimal repro without secrets; move details to GitHub issue/private security route as appropriate |
| Security report | Do not request exploit details publicly; direct to `[SECURITY_CONTACT]`, acknowledge receipt privately, follow SECURITY.md |
| Feature request | Clarify the workflow and frequency before promising; link/create an issue only with consent |
| Hostile/abusive reply | Do not pile on; answer one factual misconception if useful, then disengage/report per platform rules |

Never publish generated comments where a platform prohibits them. Never invent a user, testimonial, adoption number, benchmark, or security assurance. Never hide or delete a good-faith technical criticism merely because it hurts conversion.

## GitHub Trending calibration and 48-hour target

GitHub does not publish a stable star threshold or a formula that guarantees Trending placement. The following numbers are internal planning ranges supplied by the studio, not official GitHub thresholds:

- all-language weekly: 400–600 stars; roughly 80–150/day during the launch spike;
- TypeScript weekly: 150–400 stars; roughly 30–60/day;
- a Trending appearance may add an estimated 10–20 stars/day, but this must not be presented as measured for attesthook.

The checked-in Action bundle is marked generated in `.gitattributes`, so GitHub Linguist should classify the source by TypeScript after push. Verify the repository language bar; do not assume it.

### Calibration run, 2026-08-17–30

At the same UTC time each day, manually record the public pages:

- `https://github.com/trending?since=weekly`
- `https://github.com/trending/typescript?since=weekly`

For ranks 1–25 record date/time, rank, repository, displayed “stars this week,” total stars, primary language, and whether it was present the prior day. For total-star deltas, query public repository metadata, for example `gh api repos/OWNER/REPO --jq '{stargazers_count,language,pushed_at}'`. Do not automate around rate limits or collect user identities.

After 14 observations:

1. For each category, calculate the median and lower quartile of displayed weekly stars among ranks 15–25 and the daily total-star deltas of repositories crossing into the list.
2. Set the operational threshold to `max(studio planning floor, observed rank-25 threshold × 1.2)`.
3. Use TypeScript as the primary target only if GitHub Linguist confirms TypeScript; otherwise recalibrate for the actual language.
4. Record the observation table, formulas, missing data, and confidence. Trending is a lagging distribution signal, never a reason to manufacture engagement.

### Organic funnel forecast, not a commitment

Use a range rather than channel-attributed promises. The operating target is at least **60 organic stars in the first 24 hours and 120 in 48 hours**, then the calibrated TypeScript weekly threshold. The all-language range is a stretch. If the observation run shows higher thresholds, use those—not the studio baseline.

Record at 0, 2, 6, 12, 24, 36, and 48 hours:

- total stars and forks;
- npm downloads (not unique users and not proof of use);
- GitHub unique visitors/clones/referrers when available;
- demo/install issues, successful external reproductions, and substantive comments;
- Product Hunt/HN placement only as an outcome, not a target to manipulate.

Do not infer channel attribution where none exists. The primary product signal is not stars: count external users who run the demo, install into a repository, and use it across at least three tasks, with explicit consent for any metric submission.

## Launch-day runbook

### T−14 to T−3 days

- [ ] Run and save the Trending calibration above; sign off the resulting targets.
- [ ] Confirm canonical URLs, maintainer/backup coverage, and private security route.
- [ ] Complete real macOS smoke or keep the limitation prominent; a failure is a launch blocker if README still promises working macOS support.
- [ ] Test at least one real Claude Code session and one real Codex session if available; otherwise keep “delivery unvalidated” everywhere.
- [ ] Create the public repository only after explicit user authorization; apply `launch/github-settings.md`.
- [ ] Enable read-only default Actions permissions, branch protection, private vulnerability reporting, protected `npm` environment, npm trusted publishing, release immutability, and full-SHA Actions policy where available.
- [ ] Upload `assets/social-preview.png`; verify TypeScript language classification and topics.
- [ ] Run hosted CI, Security, CodeQL, and Dependabot; all required checks must be green.
- [ ] Create Product Hunt gallery assets and complete/schedule the listing no more than 30 days ahead.
- [ ] Human maker writes the HN submission/first comment and PH maker comment without generated or AI-edited prose.
- [ ] Obtain official Reddit rules evidence/mod approval or set Reddit to `SKIP`.

### T−48 to T−1 hours

- [ ] Freeze the release candidate except for release-blocking fixes.
- [ ] Re-run every command in Final verification below on the reviewed commit.
- [ ] Full-history gitleaks is clean after the initial commit.
- [ ] `npm view attesthook` still confirms ownership/availability as expected.
- [ ] Publish v0.1.0 only after explicit owner authorization via the reviewed tag workflow; inspect provenance and package contents.
- [ ] From an empty directory, `npx --yes attesthook@0.1.0 demo` reaches the safe block in ≤60 seconds.
- [ ] README badges/links, Action ref, npm URL, release URL, schemas, and LICENSE render correctly while logged out.
- [ ] Vulnerability reporting works and notifications reach `[MAINTAINER_NAME]`.
- [ ] Test the GIF/preview on desktop and mobile social previews.
- [ ] Prepare a status note and rollback decision owner.

### T0 to T+48 hours

- [ ] Confirm the live PH listing before sharing it; add the human-written maker comment.
- [ ] Human submits Show HN only after repo/package work anonymously and remains available.
- [ ] Publish X/LinkedIn posts manually and only from authentic accounts.
- [ ] At each checkpoint, record metrics and product failures; do not ask anyone to vote/star/comment.
- [ ] Triage bugs and security reports; ship only reviewed fixes with release notes.
- [ ] If Reddit remains HOLD, skip it without substituting another unverified community.
- [ ] At 48 hours, publish no victory claim unless figures are checked and contextualized.

## Stop conditions and contingencies

| Failure | Immediate action | Resume condition |
| --- | --- | --- |
| Registry quickstart 404/fails or exceeds 60 seconds | Stop every channel; do not tell users to use a local tarball | Correct package is public, provenance inspected, empty-dir command passes |
| CI/Security/CodeQL red | Stop launch; revert launch status to blocked | Root cause fixed, all hosted and local checks green |
| Open Critical/High security finding | Unpublish/suspend distribution where feasible; follow SECURITY.md | Fixed, regression added, formal review returns to 0 High+ |
| Receipt verification bypass or path escape | Treat as security incident; stop promotion and affected release | Fix reviewed, adversarial regression and new package verified |
| Demo/GIF no longer matches released behavior | Remove stale asset/link | Renderer and live CLI agree; asset reviewed |
| PH listing not featured or discussion is quiet | Continue answering genuine users; do not recruit votes or mass-message | No forced recovery; collect learnings for retro |
| HN post gets little traction | Do not repost unchanged or ask others to boost it | Publish again only for a materially new project/release and within HN norms |
| HN/PH moderation concern | Pause, disclose affiliation, follow moderator/support direction | Explicitly cleared or channel skipped |
| Reddit rules remain unavailable | Skip Reddit | Authenticated official rules/mod approval obtained for a later, relevant post |
| Negative technical feedback | Reproduce and document it; correct misleading copy | Evidence supports the corrected claim |
| Maintainer cannot cover comments | Backup covers only if authorized and knowledgeable; otherwise defer launch | Continuous accountable coverage exists |

If npm publication must be withdrawn, first assess user impact and security urgency. Do not run destructive unpublish/delete operations from this plan; the owner decides and executes registry/GitHub actions under the applicable policies.

## Ethical distribution rules

- Never request upvotes, stars, likes, comments, or reposts as a favor.
- Never buy, trade, compensate, or coordinate engagement.
- Never use fake accounts, fabricated testimonials, sockpuppets, mass DMs, or unsolicited repetitive replies.
- Never hide the maker affiliation or synthetic nature of the benchmark.
- Never scrape Reddit rules or user data; use an official authenticated API/export or moderator-provided evidence.
- Never target a community merely because it is large. Relevance and its current rules are prerequisites.
- Never automate human conversation. HN and Product Hunt comments must satisfy their human-authorship policies.
- Correct material errors publicly and promptly. Security details use the private reporting path until coordinated disclosure is safe.

These constraints apply even if a ranking target is missed.

## Two-week flywheel after launch

Every follow-up must ship real user value; do not create empty releases to regain attention.

| Date | Deliverable | Evidence gate |
| --- | --- | --- |
| D+1 | FAQ/docs patch from repeated questions; issue triage | Cite actual questions; no invented FAQ demand |
| D+3 | Technical article: temporary Git index, exact tree binding, and receipt trust boundary | Reproducible commands; link security limitations |
| D+5 | Publish aggregated launch learnings | Separate visits/downloads/stars from verified multi-task use |
| D+7 | v0.2 only if it contains a real fix or validated adapter improvement | Full CI/security/pack; release notes; no deadline-only release |
| D+10 | Real-session compatibility note or consented user case | At least one authorized real workflow; no raw/private logs |
| D+14 | `docs/RETRO.md` review: keep/kill/pivot | Compare against THESIS kill criteria and external activation, not star count alone |

Potential v0.2 priorities, in evidence order: macOS CI, real Claude/Codex hook-delivery matrix, a least-privilege downstream workflow example, user-supplied redaction fixtures, and signed-receipt threat-model design. Do not promise all of them.

## Final verification before Gate C decision

Run from the repository root on the exact release candidate:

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
corepack pnpm audit --prod
corepack pnpm audit
corepack pnpm pack --pack-destination artifacts/validation
gitleaks git . --no-banner --redact --verbose
gitleaks dir . --no-banner --redact --verbose --max-decode-depth=2
git diff --check
```

Then install the new tarball in a new empty directory and run `attesthook demo`. After authorized publication, repeat with the literal registry command from README. Do not treat local success as hosted CI or registry evidence.

## Source and policy ledger

All sources were retrieved on **2026-08-11**. Platform policies may change; the human rechecks them at T−48 hours.

| Source | Retrieval/query method | Launch decision supported | Confidence |
| --- | --- | --- | --- |
| [Show HN](https://news.ycombinator.com/showhn.html) and [HN Guidelines](https://news.ycombinator.com/newsguidelines.html) | Official pages, direct read | Runnable/no-signup project; maker availability; no vote solicitation; no generated or AI-edited HN text | High |
| [Product Hunt: getting started](https://help.producthunt.com/en/articles/2305333-getting-started), [posting](https://help.producthunt.com/en/articles/479557-how-to-post-a-product), and [scheduling](https://help.producthunt.com/en/articles/2724119-how-to-schedule-a-post) | Official Help Center, direct read | Personal account; Pacific launch day; listing limits/assets; first comment; schedule within 30 days | High |
| [Product Hunt points](https://help.producthunt.com/en/articles/10275873-what-are-points), [sharing](https://help.producthunt.com/en/articles/2690626-how-do-i-share-my-post), [upvote rule](https://help.producthunt.com/en/articles/484935-can-i-ask-my-community-friends-family-to-upvote-a-product), [featuring](https://help.producthunt.com/en/articles/9883485-product-hunt-featuring-guidelines), [awards](https://help.producthunt.com/en/articles/11751186-product-of-day-week-month), and [commenting](https://help.producthunt.com/en/articles/10030102-commenting-guidelines) | Official Help Center, direct read | Authentic/meaningful engagement, no requested/coordinated votes, live-ready product, no AI-generated comments | High |
| [GitHub social preview](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/customizing-your-repositorys-social-media-preview) | Official docs, direct read | 1280×640 preview asset and under-1-MB validation | High |
| [GitHub Actions policy settings](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository) and [immutable releases](https://docs.github.com/en/enterprise-cloud@latest/code-security/concepts/supply-chain-security/immutable-releases) | Official docs, direct read | Full-SHA policy and release hardening checklist | High |
| [GitHub Trending](https://github.com/trending?since=weekly) and [TypeScript Trending](https://github.com/trending/typescript?since=weekly) | Official public pages; prelaunch manual observations required | Category and observed calibration inputs only; GitHub provides no threshold guarantee in the evidence reviewed | Medium |
| [X Authenticity policy](https://help.x.com/en/rules-and-policies/authenticity) and [X Rules](https://help.x.com/en/rules-and-policies/x-rules) | Official Help Center search/read | No duplicate unsolicited content, artificial amplification, engagement exchange, or deceptive identity | High |
| [LinkedIn Professional Community Policies](https://www.linkedin.com/legal/professional-community-policies) and [spam guidance](https://www.linkedin.com/help/linkedin/answer/a1338787) | Official policy/help pages, direct read | Authentic/relevant content; no repetitive untargeted promotion or engagement bait | High |
| Reddit `https://www.reddit.com/r/commandline/about/rules.json`, `/about.json`, and equivalent `r/opensource` endpoints | Official endpoints; unauthenticated low-rate request with explicit user agent returned HTTP 403 | Rules could not be verified, so Reddit remains HOLD/SKIP pending authenticated official evidence or moderator approval | High for the failed verification; none for subreddit rules |

The launch-time recommendation and GitHub star targets are inferences built from operating coverage, the studio’s planning ranges, and the required observation protocol. They are not platform promises. Preserve the retrieval date, raw observation table, and any changed-policy notes in the launch record.

## Gate C handoff

The repository may be technically ship-ready while every external action remains pending. The user must explicitly decide:

- whether to create/make public and push the GitHub repository;
- final owner/name, description, topics, preview, Discussions, security, workflow, and branch settings;
- whether to publish `attesthook@0.1.0` and create/tag a GitHub release;
- whether the untested macOS and real-vendor hook-delivery gaps are acceptable for v0.1;
- whether the residual unsigned-receipt threat boundary is acceptable;
- who writes and submits human-authored HN/PH comments and covers responses;
- whether to launch on 2026-09-02 after Trending calibration, or choose a later staffed weekday;
- whether Reddit has adequate official rule evidence or is skipped.

**Stop here.** This document authorizes no public push, npm publish, release, Product Hunt/HN/Reddit/X/LinkedIn post, or external message.
