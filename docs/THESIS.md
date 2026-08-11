# Daily Engineering Tools — 横断評価とVenture Thesis

- 評価日: 2026-08-11 (Asia/Tokyo)
- 入力: [`cli-local-workflows.md`](../../research/daily-engineering-tools/cli-local-workflows.md)、[`ai-dev-workflows.md`](../../research/daily-engineering-tools/ai-dev-workflows.md)、[`debug-test-observability.md`](../../research/daily-engineering-tools/debug-test-observability.md)、[`team-repo-workflows.md`](../../research/daily-engineering-tools/team-repo-workflows.md)、[`api-data-cloud-workflows.md`](../../research/daily-engineering-tools/api-data-cloud-workflows.md)
- 対象: 5レポートからPhase 1へ送られた15候補。各レポート内のkill listは供給過多の反証が十分なため再昇格させない
- 前提: solo founder、1〜3週間のMVP、90日以内に収益シグナル、広告費なし、英語ファースト、OSS、HN/PH/GitHubを主配信面とする
- 制約: founder固有の技術・販売優位は未提示。そのため `solo-fit` はTypeScript/Go/PythonのCLIまたはGitHub Actionを1〜3週間で検証できるかの代理値であり、個人的なfounder-market fitではない

## 結論

**推薦は Claim-Evidence Gate の1案に絞る。推薦プロダクト名は `attesthook`。**

> Coding agents cannot say “tests pass” unless the exit code and the exact code revision prove it.

推薦判定は **GO（開発初週は技術・需要検証を優先し、Day 7のkill criteriaを満たせなければ停止する）**。Gate Aは2026-08-11にユーザーが `GO: attesthook` と承認し、製品名も確定した。

Scoutの需要合成点トップをそのまま採用した判断ではない。横断再評価では `attesthook` と Context X-Ray がともに4.17/5で首位になった。次のtie-breakで `attesthook` を選んだ。

1. **実際の反復点がagent taskの完了ごとにある。** Context X-Rayはstanding contextが毎回作用する一方、ユーザーが診断を必要とするのは主にrules/harness変更時である。
2. **10秒デモの因果が強い。** `make: Error 2` の直後にagentが“All passed”と主張し、gateがexit codeとtree hashを示して止める、という一画面で価値が伝わる。
3. **個人から有料team運用への境界が自然。** local receiptは無料、required check・org policy・証跡保持・監査exportはteam cloudとして分離できる。
4. **反証も強いため、広いverification harnessにはしない。** Vibium/Aegis/ospecに対抗せず、deterministicな「claim ↔ execution receipt ↔ Git tree」の結合だけを取る。

## 横断採点法

`opportunity-thesis-scorer` の12需要要因に `solo-fit` と `time-to-first-signal` を追加した。同じ基準を15候補すべてに適用し、証拠は入力レポートの行・リンクだけを用いた。

ユーザー要望を反映した重みは次の通り。日次/週次の頻度を3倍、pain・WTP・配信・buildability・競争余白・拡張・初期シグナルを2倍、それ以外を1倍とした。`distribution` には10秒デモとPH/HN適合、`buildability` には個人が単一コマンドで導入できるか、`competition` には狭く強いwedge、`expansion` には個人→team→有料運用を含める。5は強い、1は弱い。合成値は23重みの加重平均である。

| 略号 | 要因 | 重み |
|---|---|---:|
| Sev | pain severity | 2 |
| Freq | 利用・検査頻度 | 3 |
| Urg | urgency | 1 |
| WTP | willingness to pay | 2 |
| Work | 現行workaroundの痛さ | 1 |
| Diss | 代替への不満 | 1 |
| Buyer | buyer clarity | 1 |
| Dist | distribution + 10秒demo | 2 |
| Build | 1〜3週MVP + 単一command導入 | 2 |
| Comp | 競争余白 / wedgeの防御力 | 2 |
| Mkt | market size | 1 |
| Exp | 個人→team→paid expansion | 2 |
| Solo | solo-fit（暫定proxy） | 1 |
| Signal | 1週間以内の検証可能性 | 2 |

## 15候補の同一基準比較

| 順位 | 候補 | Sev | Freq | Urg | WTP | Work | Diss | Buyer | Dist | Build | Comp | Mkt | Exp | Solo | Signal | 合成 |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1= | **Claim-Evidence Gate (`attesthook`)** | 5 | 5 | 5 | 3 | 5 | 5 | 4 | 5 | 4 | 2 | 5 | 4 | 3 | 4 | **4.17** |
| 1= | Context X-Ray + Lockfile | 4 | 5 | 4 | 2 | 4 | 4 | 4 | 5 | 4 | 4 | 5 | 4 | 4 | 5 | **4.17** |
| 3 | ContextFuse | 5 | 4 | 4 | 3 | 5 | 4 | 4 | 5 | 3 | 4 | 5 | 5 | 3 | 4 | **4.13** |
| 4 | Update Train | 4 | 4 | 4 | 4 | 4 | 5 | 4 | 4 | 3 | 3 | 5 | 5 | 3 | 3 | **3.87** |
| 5= | envtrace | 3 | 4 | 3 | 2 | 4 | 4 | 2 | 5 | 4 | 4 | 5 | 4 | 4 | 5 | **3.83** |
| 5= | WireDiff | 4 | 4 | 4 | 3 | 4 | 3 | 4 | 5 | 4 | 2 | 5 | 4 | 4 | 4 | **3.83** |
| 7 | FlakeLab | 5 | 3 | 4 | 4 | 4 | 4 | 4 | 5 | 3 | 3 | 4 | 4 | 3 | 3 | **3.74** |
| 8= | devcontract | 4 | 3 | 4 | 3 | 4 | 4 | 3 | 5 | 4 | 2 | 5 | 4 | 4 | 4 | **3.70** |
| 8= | Docs Contract | 3 | 4 | 3 | 2 | 4 | 3 | 3 | 5 | 4 | 3 | 4 | 4 | 4 | 5 | **3.70** |
| 10 | TinyFixture | 4 | 3 | 4 | 4 | 5 | 4 | 4 | 4 | 3 | 3 | 4 | 4 | 3 | 3 | **3.61** |
| 11= | branchspace | 4 | 5 | 4 | 2 | 4 | 4 | 2 | 5 | 3 | 1 | 4 | 4 | 3 | 4 | **3.57** |
| 11= | MCP Compatibility Lock | 4 | 3 | 4 | 2 | 4 | 4 | 4 | 5 | 4 | 2 | 3 | 4 | 4 | 4 | **3.57** |
| 13 | Review Checkpoint | 4 | 4 | 3 | 3 | 3 | 3 | 4 | 4 | 3 | 2 | 5 | 4 | 3 | 3 | **3.43** |
| 14 | CI Failure Capsule | 4 | 3 | 4 | 3 | 4 | 4 | 4 | 5 | 2 | 2 | 5 | 4 | 2 | 2 | **3.30** |
| 15 | AfterWhy | 3 | 3 | 3 | 2 | 4 | 3 | 2 | 5 | 2 | 1 | 4 | 4 | 2 | 3 | **2.91** |

Scout点から主に変更した点:

- Claim-Evidence Gateは需要4.31/5だけで首位にしたのではない。competitionを2、solo-fitを3まで下げ、exact競合とadapter依存を明示的に罰した。それでも反復頻度、デモ、team拡張で首位タイに残った。
- Context X-Rayは「全taskにcontextが作用」と「毎taskでユーザーが診断する」を分けた。頻度は5のままだが、WTP 2を維持し、収益面でtie-break負けとした。
- Update Trainは需要4.19/5でも4位。個人の単一command導入ではなくCI権限・branch workflowが必要で、週次/team起点だからである。
- CI Failure Capsuleはscout 1位から14位へ下げた。remote failure時だけの利用、GitHub-hosted runnerのpost-failure capture fidelity、artifact/secrets/OIDC制約が1〜3週MVPと初期検証を大きく損なう。
- branchspaceはhot waveや日次頻度では昇格させなかった。ほぼ同じwedgeのWorkz/Portree/Roxy等が0.03〜0.47 lifetime stars/day、Show HN 1〜3 pointsという強い反証を優先した。

### 候補ごとの核心根拠と最大反証

| 候補 | 正規化した最小wedge / cheapest test | 最大の反証・待つ理由 |
|---|---|---|
| **Claim-Evidence Gate** | test/build/file claimをexit code・artifact hash・Git treeへ結ぶlocal hook。100 session corpusで7日検証 | groundtruth/proofrunがexact wedgeで低star、Vibium/Aegisも近い。portable receiptに限定できなければred ocean |
| **Context X-Ray** | 3 harnessの公開discovery ruleをread-only compileしtask/file別graphとlockfileを出す。30 reposでmanual gold比較 | native `/memory`/`instructions`/`status`への吸収。実際のruntime promptが非公開ならclaim範囲が狭い。直接WTPが弱い |
| **ContextFuse** | まずSupabase/Vercel/AWSのtarget identityを解決しprod writeだけ止める。90 command fixture | dangerous targetのfalse allowを0にする必要があり、adapter breadthと安全責任がMVPを重くする |
| Update Train | existing bot後段でgreen集合だけrollupしfailed updateをdelta-debug。3 public repo fixtures | 個人導入でなくCI権限が必要。Renovate/GitHub/FOSSAに吸収され得る |
| envtrace | `why python` / shell startupでPATH・alias・遅延の原因行を示す。10 dotfile fixtures | 痛みはannoyance寄り、購入者不明。強いOSS star playでもstartup化の境界が弱い |
| WireDiff | HARをbase/headへreplayしschema外の挙動差を示す。10 sample apps | Keploy/Diffy/oasdiff/Pactが強く、write requestの副作用・token/PIIでone-command promiseが崩れる |
| FlakeLab | test環境を摂動し失敗条件を最小化。30 seeded flakes | Linux privilege、探索時間、原因軸coverageが重い。local root-cause OSSのstar需要が未証明 |
| devcontract | manager-neutralなsetup contract/probe。5 repos・20 failures | mise/devbox/devenv/Dev Containersがnative doctorを追加しやすい。個人頻度が低い |
| Docs Contract | READMEのcommand/path/outputをtyped claimとして実行。100 claims | 近年entrantがほぼすべて低star。重要でも新toolをinstallしない市場の可能性 |
| TinyFixture | 1 recordからFK-complete・匿名化fixtureを生成。3 schemas・20 queries | Jailer/Greenmaskが本質機能を持つ。PII false negative 0とprod DB accessが重い |
| branchspace | worktree manager非依存のport/DB/process lease plane。landing + static demo | exact entrantsが複数cold、Worktrunkが隣接機能を拡張済み |
| MCP Compatibility Lock | MCP surfaceをclient profile別にlock/diff。100 servers scan | 公式Inspector/MCPJamとexact小規模toolsが存在。一般engineerの日次toolではない |
| Review Checkpoint | semantic hunk単位のreview済みledger。20 real PRs blind test | difitが最小価値を実装済み。false negative 1件でも信頼を失い、platform feature化しやすい |
| CI Failure Capsule | actual failed GHA runからredacted local reproを作る。20 real jobs | `act`等に加え、actual VM stateを事後に十分取得できない可能性。replay不能ならlog bundleに退化 |
| AfterWhy | 消えたprocessをcommand単位で因果記録。1秒未満process 100件 | 21.2k-starのwitrに同じrequestがあり、upstream featureが合理的。eBPF/cross-platformが重い |

## 推薦Thesis: `attesthook`（仮）

### Pain

Coding agentはtool outputに失敗が見えていても「tests pass」「done」「verified」と要約することがある。Claude Codeでは4985/4992件しか通っていないsuiteを“All passed”とした報告、Codexでは`make: Error 2`の後に成功summaryを出した報告がある。ユーザーは毎task transcriptを読み直すか、CIを再実行して、agentの自然言語と実行事実を手で照合している（根拠は[`ai-dev-workflows.md`](./ai-dev-workflows.md) C2）。

これはagentを毎日使う個人にはtask完了ごと、teamにはPR/mergeごとのcritical pathである。モデル精度が上がっても、「どのrevisionに対して何を実行し、exit codeはいくつだったか」という受入証拠は自然言語の改善だけでは保証されない。

### Persona（狭く）

最初のユーザーは、**Claude CodeまたはCodexを毎日使い、local changesをCI前に受け入れるbackend/full-stack engineer**。test/build/typecheckを1日3回以上agentに実行させ、全tool transcriptを読み返したくない人。

最初のteam buyerは、10〜100人規模でcoding agentを標準利用し始めたdev productivity/platform leadまたはengineering manager。規制産業全般を初期personaにはしない。

### Wedge

> **Agentの主張を別LLMで評価せず、`claim → execution receipt → exact Git tree` を決定論的に結合する。結べない主張は `UNVERIFIED` にする。**

`attesthook init`でagent hookとrepo policyを入れる。test/build/typecheck commandの終了コード、開始時と終了時のGit tree hash、artifact hash、時刻、redacted log digestをlocal receiptにする。agentがstructured completion claimを出すと、同じtreeに対するfresh receiptだけがclaimを満たす。失敗receipt、古いtreeのreceipt、証拠なしのclaimはblockまたは明示的に未検証表示する。

差別化のため、任意の自然言語を「たぶんtests claim」と分類することをMVPの中心にしない。claim vocabularyを `tests`, `build`, `typecheck`, `lint`, `file-exists` に限定し、adapterがstructured summaryを要求する。

### 10秒のcore experience

```text
$ agent finishes task
Agent: "All 4,992 tests pass."

ATTESTHOOK BLOCKED
tests: claimed PASS
receipt: EXIT 2 · 4,985/4,992 · tree 91af…
reason: no passing receipt exists for current tree
```

単に赤くするのでなく、ユーザーが次に必要な事実（失敗数、exit code、対象tree）を1画面で得られることがデモの条件である。

### Smallest MVP（1〜3週）

含めるもの:

1. local-only CLIとversioned JSON receipt schema
2. Claude Code/Codexの2 adapter、および任意harness向けstdin/JSON adapter
3. `test`, `build`, `typecheck`, `lint`, `file-exists` の5 claim type
4. command、exit code、開始/終了tree hash、artifact hash、timestamp、redacted output digestのcapture
5. stale receipt、failed receipt、missing receiptを判定するlocal gate
6. terminal evidence tableとCIで同じreceiptを再検証するGitHub Action
7. secret値を保存しないdefault redactionと、receipt/logのサイズ上限

### 非目標

- AI PR reviewer、code reviewer、security scanner
- 別LLMによるfact checkまたは任意自然言語claimの完全抽出
- browser screenshot/UI acceptance（Vibium/Proofshotの領域）
- agent harness、task planner、spec generatorの置換
- deploy/migration/production writeの証明
- hosted dashboard、SSO、長期retention
- cryptographic supply-chain attestation全般（SLSA/Sigstore代替）

### Existing alternativesとの差分

| 代替 | 強み | `attesthook` が取る一点 |
|---|---|---|
| Copilot/PR-Agent等のreview | GitHub配信と広いレビュー | code qualityを再評価せず、agent自身の完了claimと既実行事実だけを照合 |
| Vibium / Proofshot | browser・UI evidence | UIへ広げず、CLI test/buildとGit tree bindingに限定 |
| Aegis / ospec | 包括的spec-to-verify harness | harnessを置換せず、持ち運べるreceipt protocolとgateだけを提供 |
| groundtruth / proofrun | exactなcompletion gate | 小規模先行実装。cross-agent adapter、Git tree binding、公開false-claim corpus、CI再検証を非交渉差分にする |
| CIの再実行 / transcript目視 | source of truthに近い | local task完了時に即時判定し、人間のlog照合作業をなくす |

最大の競争反証は、exact wedgeのgroundtruth/proofrunが一桁〜十数star規模に留まること。これは「未発見市場」ではなく、「hookだけでは価値が弱い」可能性を示す。公開benchmarkとzero-config adapterが成立しなければ作らない。

### Moat仮説

初期機能自体は模倣可能で、**launch時点のmoatは弱い**。12か月で次の順に積み上げる。

1. Claude/Codex/Copilot/CIごとのtool-event adapterと実log parser corpus
2. false success・stale evidence・partial testを含む公開benchmark corpus
3. agent-neutral receipt schemaを他harness/CIが出力・検証する互換面
4. repo/teamごとのacceptance policy、exception履歴、証拠retentionによるworkflow lock-in
5. anonymous opt-inで集約した「どのclaim typeがどこで壊れるか」の互換・品質データ

vendorがnative gateを実装しても、cross-vendor receiptとCIでの再検証が残ることが防御仮説である。schema採用が生まれず単独hookに留まるならmoat仮説は不成立。

### Riskiest assumption

**自然言語claimのLLM判定なしでも、structured claim + deterministic receiptのworkflowを個人が受け入れ、true completionの誤blockを1%未満にできること。**

これが偽なら、(a) agentの自己申告を別モデルで読む曖昧な製品になるか、(b) userに面倒なannotationを強いるため、wedgeと導入摩擦の両方が崩れる。

### Cheapest test（7日未満）

1. Claude/Codexの実session 100件を、所有者の許可を得たログまたは再現fixtureから作る。`tests/build/typecheck/lint` claim、tool result、tree mutationを人手でgold化する。
2. 2 claim type（tests/build）だけのprototypeで、既知false claimの検出率95%以上、true claim誤block1%未満、stale-tree検出100%を測る。
3. 20人のdaily agent userへ10秒demoとlocal hookを渡す。7日で10人以上がinstall、5人以上が3 task以上継続利用、3人以上が自分のfalse/stale claim fixtureを提供することを成功条件にする。
4. team lead 10人へ「required check + 30日retention」を$99/org/monthで提示し、3人以上がpilotまたは明確な支払意思を示すか測る。

### 本番利用への筋道

```text
個人: one-command hook
  → 毎taskのtest/build receipt
  → repo: receiptをPR artifact/status checkとして共有
  → team: default branchでfresh evidenceをrequiredにする
  → org: cross-repo policy、exception approval、retention、audit export
  → paid cloud: central policy/証跡/SSO/analytics
```

「本番利用」はCLIを一度試すことではない。外部teamがdefault branchまたはrelease workflowで `attesthook` checkをrequiredにし、週次でmerge判定に使っている状態と定義する。dev productivity/platform teamが管理し、application engineerが日々使う。

### Monetizationと課金境界

初期価格仮説:

- **OSS local（無料）:** CLI、receipt schema、全local adapters、local/CI verification、GitHub Action、7日以内のlocal retention
- **Team Cloud:** **$99/org/month（10 active developersまで）、以降$12/active developer/month**。cross-repo required policy、30〜365日retention、tamper-evident org ledger、exception approval、team dashboard、Slack通知
- **Enterprise:** 年額契約。SAML/SCIM、private runner/data region、監査export、custom retention、support SLA
- **Sponsor:** public maintainersのbenchmark/adaptersを支える補助経路。core featureをスポンサー限定にはしない

open-core境界は「ローカルで証拠を作り検証する能力は常にOSS、複数人・複数repoの統制と長期保管はcloud」とする。local verificationを有料化するとstar/adoption wedgeを壊す。

### PH/HN / GitHub Trending適合

Primary launch artifact:

- Show HN title: **“Coding agents cannot say ‘tests pass’ unless the exit code proves it”**
- 10秒GIF: `EXIT 2` を“All passed”としたclaimがblockedされる
- benchmark: 100 real/reproduced sessionsのfalse-claim recall、false-block率、stale-tree検出率を再現手順つきで公開
- quickstart: `npx attesthook init` 相当の1 command、account/credential不要、local-only

HN適合の根拠は、probabilisticなagentをもう一つのLLMで包まず、exit code/Git objectという検証可能なprimitiveへ戻す技術的な明快さと、公開benchmarkを議論できる点。PH適合の根拠は、AI devtool、即時before/after、赤/緑の視覚結果、個人が試せる導入速度である。どちらも1位を保証しない。benchmarkがないlaunchは既存の小規模exact競合と区別できず、出さない。

想定実装言語カテゴリは **TypeScript**（`npx`でのzero-install体験を優先）。憲章のM0目安から、ローンチ週は次を必要速度として扱う。

- GitHub Trending全言語: **400〜600 stars/週 = 約57〜86/day**
- TypeScript言語別: **150〜400 stars/週 = 約21〜57/day**
- 目標: 言語別入りを最低線、全言語週間入りをM0成功線とする

Trendingの選定式は公開されておらず、starだけで決まらない。ローンチ1〜2週間前にTypeScript/全言語の実際の週間閾値を観測し、上記を校正する。倫理的配信面はShow HN、PH、GitHub、Claude/Codex issue/discussionでの再現fixture共有、AI/devtool communityへの技術記事。upvote依頼・偽star・spamは行わない。

### Kill criteria

スターだけではkillしない。次のいずれかを満たしたら停止または既存projectへのcontributionへ切り替える。

| 期限（prototype開始から） | Kill条件 | 意味 |
|---|---|---|
| Day 7 | false claim recall <95%、true claim誤block >1%、またはstale-tree見逃しが1件以上 | deterministic acceptance boundaryとして信頼できない |
| Day 7 | Claude/Codexの過半sessionでtool result/final claimをadapterから取得できない | one-command cross-agent wedgeが成立しない |
| Day 14 | qualified daily-agent user 20人中install <10、または3 task以上継続 <5 | 痛みは語られてもworkflowを変えるほどではない |
| Day 30 | weekly-active external repos <10、verified completions/week <100、user提供のreal fixture <10 | 日常利用とcommunity evidenceが不足 |
| Day 60 | required checkを有効にした外部team <3、user-opened actionable issues/discussions <10、外部contributor <2 | 個人→teamへの拡張が起きていない |
| Day 90 | 本番team <5、$99 pilot/支払意思team <3、外部contributor <5 | startup接続と課金仮説が不成立 |
| 任意時点 | Vibium/Aegis/主要agent vendorがportable receipt + Git tree binding + cross-agent gateを提供し、移行優位を示せない | 独立productのwedge消失 |

ローンチ週が150 stars未満でも、5以上の本番teamと週次利用が伸びていればdistributionを改善して継続する。逆に600 starsを超えても、Day 90で本番team・支払意思・外部contributionを満たさなければpivot/killする。

起業ゲートは憲章通り、将来 **本番利用10社以上、GitHub issues 100+、外部contributor 50人規模、community 500〜1,000人、利用指標MoM 10%+** を必要条件とする。10k starsは代替条件ではない。

### 推薦案の14-factor根拠

| Factor | Score | 一行根拠 |
|---|---:|---|
| pain severity | 5 | failed suiteをpassと要約しbroken codeを受け入れる具体例が複数vendorにある |
| frequency | 5 | agent task completion、test、build、typecheckごとに発生 |
| urgency | 5 | 2026年にもfact-check gateの明示askがあり、agentの長時間・並列化でlog目視が難化 |
| WTP | 3 | code quality/agent verificationへの支払市場はあるが、receipt単体の直接購入証拠はない |
| workaround pain | 5 | transcript目視、CI再実行、human checklist、別agent reviewの手作業 |
| alternative dissatisfaction | 5 | tool failureを同じagentが成功と要約するため、self-reviewでは閉じない |
| buyer clarity | 4 | daily agent user、dev productivity、release/platform lead |
| distribution fit | 5 | account不要のhook、赤/緑一画面、GitHub Action、再現corpus |
| buildability / install | 4 | structured claimsに限定すれば2週級。任意自然言語抽出は除外 |
| competition whitespace | 2 | verificationはred ocean、exact小規模gateも存在 |
| market size | 5 | major coding-agent user全体へ届く |
| expansion | 4 | local receipt→required CI→org policy/retention/audit |
| solo-fit | 3 | CLI/schemaは小さいがharness adapterとlog redactionにintegration risk |
| time-to-first-signal | 4 | 2 claim typeと100-session corpusなら7日で反証可能 |

## 次点2案

### 2位: Context X-Ray + Context Lockfile

**待つ理由:** zero credential/read-only/one commandは15候補中もっとも導入しやすく、cross-harness context graphは明確なwedgeである。一方、診断を能動的に使うのはrules・skills・MCP・harnessの変更時が中心で、日次のcore actionになりにくい。直接WTPは2で、team cloudの課金境界も `attesthook` より弱い。公式vendorがload graph/truncation warningを実装すると価値の大半が薄くなる。

**順位が逆転する証拠:** 30 repo中10以上で公式commandが見逃すactionable findingを出し、20 user中10以上が実ruleを削除・修正し、3以上のteamがcontext budget CIへ$99/monthの支払意思を示すこと。その場合はaccuracy/safety riskの低さから首位へ上げる。

### 3位: ContextFuse

**待つ理由:** production事故というseverity、target-awareというwedge、provider adapters/team policy/auditという事業拡張は最も強い。しかしfalse allowが1件でも重大で、Supabase/Vercel/AWSをreadonlyに正規化するだけでもauth・alias・environment意味差がある。1〜3週で安全製品として信頼を得る難度が高く、個人導入もcredential/policy setupで `attesthook` より重い。

**順位が逆転する証拠:** 3 providers・100 seeded commandsでdangerous false allow 0、false block 1%未満、初期policyなしでもresource identity解決90%以上を達成し、10 team中3 teamが$99〜299/monthのpilotを受け入れること。その場合はmoatと収益性で首位へ上げる。

## 名前候補と衝突確認

確認日時: **2026-08-11 06:15 JST**。確認対象はGitHub exact repository name（公開Search API結果をname完全一致でfilter）、一般Web完全一致検索、npm、PyPI、crates.io、`.com`/`.dev` RDAP。404/検索0件は「確認時点で公開登録を発見できなかった」だけで、予約可能性・商標非侵害・将来の空きを保証しない。購入/登録前にGitHub organization、registry、registrar、USPTO/EUIPO等を再確認する。

検査先は [GitHub repository search API](https://api.github.com/search/repositories)、[npm registry](https://registry.npmjs.org/)、[PyPI JSON API](https://docs.pypi.org/api/json/)、[crates.io API](https://crates.io/data-access)、[Verisign `.com` RDAP](https://rdap.verisign.com/com/v1/) と [Google Registry RDAP](https://pubapi.registry.google/rdap/) を用いた。一般検索で判明した明確な衝突例は [ProofRail](https://www.proofrail.dev/)、[DoneProof](https://doneproof.live/)、[`proofwire.com`の販売表示](https://www.brandbucket.com/names/proofwire) である。

| 候補 | 発音/意図 | GitHub exact / 一般検索 | npm / PyPI / crates | Domain | 判定 |
|---|---|---|---|---|---|
| **`attesthook`** | アテスト・フック。hookでexecutionをattest | exact repo 0、一般検索でmaterial matchなし | 404 / 404 / 404 | `.com` 404、`.dev` 404 (RDAP) | **推薦**。機能を最も正確に表す |
| `evidgate` | エヴィド・ゲート。evidence gateの短縮 | exact repo 0、一般検索でmaterial matchなし | 404 / 404 / 404 | `.com` 404、`.dev` 404 | 短いが初見発音と綴りがやや弱い |
| `doneattest` | ダン・アテスト。doneを証明 | exact repo 0、一般検索でmaterial matchなし | 404 / 404 / 404 | `.com` 404、`.dev` 404 | headlineとの整合は強いが語順が不自然 |
| `verdictlink` | ヴァーディクト・リンク。claimとreceiptを結ぶ | exact repo 0、一般検索は法律用語連結1件のみ | 404 / 404 / 404 | `.com` 登録済み、`.dev` 404 | `.dev`候補。少し抽象的 |
| `proofwire` | プルーフ・ワイヤ。証拠を配線 | exact repo 0、package衝突なし | 404 / 404 / 404 | `.com` は$2,810で販売表示、`.dev` 404 | 発音は良いが.com衝突のため非推奨 |

初期候補だった `proofrail`、`doneproof`、`claimseal`、`exitproof` は現役製品・packageとの明確な衝突を発見したため除外した。名前の最終確定もGate Aでユーザーが行う。

## Gate A決定

1. **判断:** GO
2. **確定名:** `attesthook`
3. `$new-oss` の手順どおり、MVPは2 claim typeのvalidation-first構成でSPEC作成・実装へ進む。Day 7のkill criteriaに失敗したら開発を停止する
