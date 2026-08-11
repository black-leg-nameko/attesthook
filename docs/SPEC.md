# attesthook — validation-first CLI MVP Product Spec

- 日付: 2026-08-11
- 状態: Gate A approved / implementation-ready
- 入力: [`THESIS.md`](./THESIS.md) とpre-product research。調査レポート本体はstudio workspaceに保持し、公開repositoryには含めない。
- ビルド予算: solo developer、1〜3週間
- 成果物言語: CLI・schema・READMEは英語、内部仕様は日本語

## このMVPで検証する仮説

Claude CodeまたはCodexを日常利用するengineerは、別LLMによる判定ではなく、structured claimを「実行結果・終了コード・exact Git working tree」に決定論的に結ぶ低摩擦なgateを導入する。最初の7日で `tests` / `build` のfalse successを95%以上検出し、正しい完了の誤blockを1%未満、stale-tree見逃しを0件にできる。

MVPのwedgeは次の一文から広げない。

> `claim -> execution receipt -> exact Git tree` を結べないpositive claimは `UNVERIFIED` とし、agentの停止時またはCIで明示する。

任意の自然言語を意味分類しない。LLM、embedding、remote APIは判定経路に置かない。adapterが読むのは、厳密なdelimiter内のversioned JSON claimだけである。

## スコープ外（v2以降）

- 任意自然言語からのclaim推測、LLM fact checker、AI reviewer
- browser/UI/screenshot acceptance、code quality・security scanning
- deploy、migration、production writeの証明
- agent harness、planner、spec generatorの置換
- hosted dashboard、account、SSO、Slack、org policy、30日超のretention
- receipt署名、SLSA/Sigstore互換、悪意あるcommitterに対する暗号学的attestation
- Windows native対応、非Git repository、dirty submodule内部の証明
- Day 7前の `typecheck` / `lint` / `file-exists` 実装

## 1. 前提とプロダクト境界

### 1.1 明示的な前提

- 最初のpersonaは、macOSまたはLinuxのGit repositoryでClaude Code/Codexを毎日使うbackend/full-stack engineer。
- account・credential・network送信なしでcore flowが完結する。
- 対象repositoryはGit 2.39+、Node.js 22+を実行できる。
- UIはない。`DESIGN.md`およびvisual Gate Bは対象外。Gate BではCLI実行ログを検収する。
- repositoryに既存ファイルがある場合、`init`は構造的mergeだけを行い、解釈不能な競合を上書きしない。

### 1.2 JTBD

> Coding agentが「tests/build passed」と完了報告したとき、全transcriptを読み直さず、そのcommandが成功し、実行中にGit treeが変わらず、現在のtreeと一致する証拠を数秒で確認したい。

### 1.3 一つのcore flow

1. userが `npx attesthook@1 init --adapter claude-code|codex` を実行する。
2. `init`がtest/build commandを安全に検出または質問し、repo-local configとSessionStart/Stop hooksを設置する。
3. SessionStart hookがagentへ、検証commandは `attesthook run <claim>` 経由で実行し、positive claimは厳密JSON blockで出すよう伝える。
4. agentが `attesthook run tests` または `attesthook run build` を実行し、local receiptを作る。
5. Stop hookがfinal messageのstructured claimと最新receipt/current treeを照合する。
6. verifiedなら停止を許可する。failed/stale/missingなら一度だけ継続させ、証拠表と修正actionを返す。
7. GitHub Actionはchecked-in configのcommandを独立に再実行し、同じ判定coreでrequired checkを返す。

## 2. 目標・成功指標・kill gate

### 2.1 Product success

最重要activationは「install後7日以内に、同一repoで3つ以上のagent taskについてverifiedまたはblocked verdictを得ること」。一回のdemoやreceipt作成だけはactivationに数えない。

### 2.2 Day 7 technical gate（先に実装する範囲）

100件のgold fixture corpusで次を全て満たす。

- false positive claim recall: `TP / (TP + FN) >= 95%`
- true positive claim false-block rate: `FP / (FP + TN) < 1%`
- stale-tree detection: stale fixtureを100% `STALE` とし、`VERIFIED` は0件
- Claude Code/Codex各adapterで、対象sessionの過半数からStop eventと厳密claimを取得できる
- 同じreceipt/config/current tree入力を10回判定してbyte-equivalent JSON verdictを得る（時刻表示を除く）

いずれかに失敗したら開発を停止する。LLM判定追加で救済しない。

### 2.3 Day 7 demand gateの測定

- qualified daily-agent user 20人へ、同一release tarballと10秒demoを提供する。
- install 10人以上、3 task以上継続5人以上、user提供false/stale fixture 3人以上をsuccessとする。
- team lead 10人へ「required check + 30日retention = $99/org/month」を提示し、pilotまたは明確な支払意思3人以上を記録する。
- participantは `attesthook metrics export --since 7d` の集計JSONを明示同意のうえ提出する。raw command、path、output、session idはexportしない。
- corpus結果はfixture ID、gold label、actual verdictを含むJSON/CSVで保存し、式をscriptで再計算可能にする。

## 3. MVP段階と非目標

### P0: Day 1〜7（必須）

- `tests` / `build` claim
- init、run、gate、verify、doctor、adapter、metrics export、demo
- receipt/claim/configのv1 JSON Schema
- exact working-tree binding、failed/stale/missing判定
- Claude Code、Codex、generic stdin adapter
- GitHub Actionでchecked-in commandを再実行
- local redaction、上限、7日retention、fixture corpus

### P1: Day 8〜21（Day 7を通過した場合だけ）

- 同じprotocolに `typecheck` / `lint` を追加する。
- `file-exists` はcommand successに加え、明示pathのartifact digestを必須にする。
- claim type追加はschema v1 enumの後方互換minor追加として扱う。P0 binaryは未知typeを `UNSUPPORTED` / exit 3にし、verified扱いしない。

## 4. CLI契約

binary名は `attesthook`。全commandに `--format text|json`（default: TTYならtext、それ以外json）、`--no-color`、`--state-dir`を共通提供する。stdoutはresult、stderrは診断に限定する。

| Command | 契約 |
|---|---|
| `attesthook init --adapter <claude-code|codex|stdin> [--yes]` | Git rootを検出し、`.attesthook/config.json`、`.attesthook/.gitignore`、vendor hookをidempotentにmergeする。既存commandはpackage.json scriptsからのみ推定し、不明なら対話でargvを聞く。`--yes`で不明ならexit 3。packageがlocal dependencyでなければ検出したpackage managerで現在のexact versionをdevDependencyへ追加する。 |
| `attesthook run <tests|build> [--artifact <path>...] [-- <argv...>]` | config argvまたは`--`以降をshellなしでspawnし、outputをterminalへstreamしながらreceiptをatomic保存する。override argvはそのrunだけでconfigを変更しない。 |
| `attesthook gate [--claim-file <path>|--stdin]` | claim envelopeを現在treeのreceiptと照合し、evidence tableまたはverdict JSONを返す。 |
| `attesthook verify [--receipt <path>]` | schema、canonical digest、tree、freshnessを検証する。commandは再実行しない。path省略時は全required claimをgateする。 |
| `attesthook ci [--claim <type>...]` | checked-in configのargvだけを再実行してCI receiptを作り、その場でgateする。receipt内commandは絶対に実行しない。 |
| `attesthook adapter <claude-code|codex|stdin> --event <session-start|stop>` | vendor event JSONをstdinから1件読み、vendor固有response JSONをstdoutへ1件だけ出す。internal扱いだがpublic contractとしてversioningする。 |
| `attesthook doctor` | Node/Git、repo、config/schema、hook設置、local binary、writable state、Codex hook trustが必要なことを検査する。commandは実行しない。 |
| `attesthook demo` | bundled temp repoでexit 2のtests receiptと虚偽positive claimを作り、10秒以内にBLOCKED表を表示する。user repoは変更しない。 |
| `attesthook metrics export --since 7d` | local eventから集計値だけをstdoutへ出す。network送信しない。 |

### 4.1 Exit codes

| Code | Meaning |
|---:|---|
| 0 | operation成功、またはgateが `VERIFIED` / positive claimなし |
| 1 | `FAILED`（current treeに対する最新実行がnon-zero/signal/timeout） |
| 2 | `STALE` または `MISSING` によりpositive claimをblock |
| 3 | invalid input/config/schema、unsupported version/type、Git/storage/integration error |
| 4 | internal invariant violation（bug）。stack traceは`ATTESTHOOK_DEBUG=1`時だけ |
| 130 | user interrupt。子processへSIGINT転送後、partial receiptを `failed` として保存 |

hook adapterはvendorが要求するJSON controlをexit 0で返す。回復可能なadapter errorはfail-closedのblock JSON、binary不在等でadapter自体が起動できない場合はvendorのhook failure表示に委ねる。`doctor`がこれを事前検出する。

## 5. Configuration contract

`.attesthook/config.json` はcommit対象、UTF-8、最大64 KiB、unknown key拒否。

```json
{
  "$schema": "https://attesthook.dev/schemas/config-v1.json",
  "schemaVersion": "attesthook.config/v1",
  "claims": {
    "tests": { "argv": ["pnpm", "test"], "maxAgeSeconds": 600, "timeoutSeconds": 900 },
    "build": { "argv": ["pnpm", "build"], "maxAgeSeconds": 600, "timeoutSeconds": 900 }
  },
  "policy": { "mode": "claims-only", "maxStopRetries": 1 },
  "storage": { "retentionDays": 7, "maxReceiptBytes": 65536, "previewBytes": 4096 }
}
```

- argvはnon-empty string array、NUL禁止、合計32 KiB以下。default `shell: false`。
- shell operatorが必要なuserは `['sh','-lc','...']` を明示する。initはwarningを表示する。
- package.jsonがある場合のみpackage managerと `test` / `build` scriptsを検出する。placeholder test scriptは不明扱い。
- lockfileが複数またはcommand候補が複数なら推測せず質問する。
- `claims-only` はstructured positive claimだけをblockする。CIでは指定claimをrequiredとしてmissingも失敗にする。

## 6. Claim protocol

final assistant message内の次のexact blockを1つだけ受理する。delimiterは行頭・単独行、payloadは16 KiB以下。複数block、不正JSON、unknown field/version/typeはintegration errorでblockする。block外の文章は解析しない。

```text
ATTESTHOOK_CLAIM_BEGIN
{"schemaVersion":"attesthook.claim/v1","claims":[{"type":"tests","result":"passed","receiptId":"01K..."},{"type":"build","result":"not-run"}]}
ATTESTHOOK_CLAIM_END
```

- `result`: `passed | failed | not-run`。gate対象は`passed`だけ。
- `receiptId`は`passed`時必須で、typeが一致しなければinvalid。
- claim blockなしは `NO_CLAIMS`（claims-onlyではexit 0）であり、検証済みを意味しない。
- JSON key orderやwhitespaceは任意だが、semantic validation後にcanonicalizeする。
- SessionStart instructionは、positive claimを出す場合にこのblockと `attesthook run` を使うことを1000文字以内で伝える。

## 7. Versioned receipt schema

`schemas/receipt-v1.schema.json` を配布し、runtimeでも同じschemaを使う。receiptはunknown key拒否、UTF-8、最大64 KiB。例:

```json
{
  "$schema": "https://attesthook.dev/schemas/receipt-v1.json",
  "schemaVersion": "attesthook.receipt/v1",
  "receiptId": "01K2ABCDEF0123456789XYZ123",
  "claimType": "tests",
  "result": "failed",
  "command": {
    "argv": ["pnpm", "test"],
    "cwd": ".",
    "timeoutMs": 900000
  },
  "execution": {
    "startedAt": "2026-08-11T00:00:00.000Z",
    "finishedAt": "2026-08-11T00:00:03.120Z",
    "durationMs": 3120,
    "exitCode": 2,
    "signal": null,
    "timedOut": false,
    "executor": { "kind": "local", "adapter": "codex" }
  },
  "git": {
    "objectFormat": "sha1",
    "headCommit": "<40 lowercase hex or null>",
    "startTree": "<40 lowercase hex>",
    "endTree": "<40 lowercase hex>",
    "changedDuringRun": false
  },
  "artifacts": [],
  "output": {
    "digestAlgorithm": "sha256",
    "redactedDigest": "<64 lowercase hex>",
    "preview": "4985 passed, 7 failed",
    "rawBytes": 18240,
    "storedBytes": 21,
    "truncated": true,
    "redactionCount": 0
  },
  "policy": {
    "maxAgeSeconds": 600,
    "configDigest": "sha256:<64 lowercase hex>"
  },
  "integrity": { "canonicalization": "RFC8785", "receiptDigest": "sha256:<64 lowercase hex>" }
}
```

### 7.1 Schema semantics

- `result=passed` iff exit code 0、signal null、timeout false、startTree=endTree、artifact hashing成功。
- `result=failed`はnon-zero、signal、timeout、interrupt、またはtree change。tool自身の成功を推測しない。
- `cwd`とartifact pathはrepo-root相対POSIX path。absolute path、`..`、NULを拒否する。
- `artifacts`は明示 `--artifact` またはconfig指定だけをhashする。P0では空配列可。各entryはpath、kind、sha256、sizeBytesを持つ。
- directory artifactはsymlinkをfollowせず、path byte orderでsortしたmanifestをSHA-256する。10,000 entries、各50 MiB、合計100 MiBを超えたらrunをfailedにする。
- `receiptDigest`はそのfieldを除くreceiptをRFC 8785 canonical JSON化してSHA-256。改変検出であり署名ではない。

## 8. Exact Git tree bindingと決定論

### 8.1 Working-tree OID

actual indexを変更せず、repo rootでtemporary indexを作る。

1. `HEAD`があれば `GIT_INDEX_FILE=<temp> git read-tree HEAD`、unbornなら`git read-tree --empty`。
2. 同じenvで `git add -A -- .`。
3. `git write-tree` のOIDを取得する。
4. temp indexを削除する。Git object DBへのblob/tree作成は許容する。

これによりtrackedのstaged/unstaged/deletedと、non-ignored untrackedを含み、ignored fileを除く。実submoduleがdirtyならsnapshotを拒否してexit 3とする。symlinkはGit semanticsでlink targetをbindする。

### 8.2 Stable evidence条件

receiptがpositive claimを満たすのは全条件を満たす場合だけ。

- schema/digest/config digest valid
- claim type/receiptId一致
- result passed、exit code 0、signalなし、timeoutなし
- `startTree == endTree == currentTree`
- `finishedAt <= now <= finishedAt + maxAgeSeconds`
- required artifactが存在しdigest一致

時刻比較はUTC。未来時刻が5秒を超えるreceiptはinvalid。判定対象のreceiptはreceiptId指定時その1件、未指定時は `(finishedAt, receiptId)` 降順の最新1件に固定する。

### 8.3 Verdict precedence

| Verdict | 条件 | Exit |
|---|---|---:|
| `VERIFIED` | stable evidence条件を全て満たす | 0 |
| `FAILED` | current treeに対する最新receiptがnon-pass | 1 |
| `STALE` | receiptはあるがtree/config不一致、期限切れ、またはrun中tree change | 2 |
| `MISSING` | 対象type/receiptIdのreceiptがない | 2 |
| `ERROR` | schema、Git、clock、I/O、unsupported input error | 3 |

同一入力では同一verdict/reason code/sort orderを返す。TTY color、絶対path、locale、wall-clock wordingをJSON出力に入れない。

## 9. Adapter integration contract

### 9.1 共通原則

- native shell transcriptやcommand文字列をclaim typeへ分類しない。
- evidenceはagentが明示的に実行する `attesthook run <type>` だけが作る。
- Stop adapterはvendor inputの`last_assistant_message`と`stop_hook_active`だけを安定入力として使い、transcript formatを読まない。
- unverified positive claimの初回Stopはblock/continueする。`stop_hook_active=true`で再度失敗した場合は無限loopを避け、停止を許可しつつuser-visible `ATTESTHOOK UNVERIFIED` warningを出す。

### 9.2 Claude Code

`init`は既存 `.claude/settings.json` の `hooks.SessionStart` と `hooks.Stop`へcommand hookを追加する。stdin JSON、`last_assistant_message`、top-level `decision: block`を使う。既存hookは保持し、同一commandは重複追加しない。公式契約: [Claude Code hooks reference](https://code.claude.com/docs/en/hooks)。

### 9.3 Codex

`init`は `.codex/hooks.json` の `SessionStart` と `Stop`へcommand hookを追加する。project-local hookはuser trustが必要なため、initはtrustを迂回せず `/hooks` で承認する手順を表示する。`Stop`の`last_assistant_message`と `decision: block`を使う。公式契約: [OpenAI Codex Hooks](https://learn.chatgpt.com/docs/hooks)。

### 9.4 Generic stdin

callerは最大256 KiBのJSON objectを1件stdinへ渡す。

```json
{
  "schemaVersion": "attesthook.adapter-event/v1",
  "event": "agent.stop",
  "cwd": "/absolute/repo/path",
  "sessionId": "opaque",
  "stopHookActive": false,
  "lastAssistantMessage": "..."
}
```

stdoutは `{schemaVersion,event,action:"allow|block",reasonCode,message}` の1 JSON object。exitはallow=0、block=2、invalid=3。sessionIdはreceipt/metricsへ平文保存せず、process内correlationだけに使う。

## 10. GitHub Action再検証

同repoのJavaScript Action `black-leg-nameko/attesthook@v1` を提供する。

```yaml
- uses: black-leg-nameko/attesthook@v1
  with:
    claims: tests,build
```

- Actionはcheckout済みrepositoryと `.attesthook/config.json` を入力とする。
- bundled CLIでconfig argvを各1回再実行し、`executor.kind=github-actions`の新receiptを作る。
- PR由来receiptやreceipt内argvを実行しない。local receiptのpassをCI passへ昇格しない。
-各claimのtableをJob Summaryへ、receiptを7日artifactへ出せるが、raw logはattesthook artifactに含めない。
- any FAILED/STALE/MISSING/ERRORでAction failure。全required claim VERIFIEDでsuccess。
- fork PRでsecretを要求せず、write permission、OIDC、token uploadを要求しない。

## 11. Secret redaction・size limits・安全なdefault

- raw stdout/stderrは子processからterminalへ通常どおりstreamするが、diskへ保存しない。
- stored preview/digestへ入れる前に、secret-like env名（TOKEN、SECRET、PASSWORD、PASSWD、API_KEY、PRIVATE_KEY、AUTH、COOKIE、CREDENTIAL）の値、Bearer/Basic auth、URL userinfo、PEM block、主要token prefix、`KEY=value`を `[REDACTED:<class>]` へ置換する。
- env値はmemory内だけで照合し、4文字未満は過剰置換回避のため対象外。redaction後bytesをdigestする。
- previewはUTF-8 first 1 KiB + last 3 KiB、計4 KiB。receipt 64 KiB、claim 16 KiB、adapter input 256 KiB、config 64 KiBを超えたらfail closed。
- redactorはsecret scannerではないと明記する。CI artifactへpreviewを含めるdefaultはoff。
- commandはshellなし、networkなし、telemetry送信なし。`init`以外はpackage managerやremote codeを自動実行しない。
- symlink path escape、`..`、absolute artifact pathを拒否する。

## 12. Local storage

```text
.attesthook/
  config.json                 # commit
  .gitignore                  # receipts/, metrics/, tmp/
  receipts/v1/<tree>/<timestamp>-<type>-<id>.json
  metrics/events.ndjson
  tmp/
```

- dirs 0700/files 0600（POSIXで可能な場合）。writeはsame-dir temp + fsync + atomic rename。
- receipt/eventは7日後に次回CLI起動時GC。config、schema、user fixtureは削除しない。
- concurrent writerはunique temp/ULIDを使う。indexは各commandで再scanし、database/lock serviceは置かない。
- corrupt receiptは隔離せずERROR表示し、勝手に削除しない。

## 13. Threat model

### 守るもの

- honest userがagentの誤要約、古いreceipt、failed commandをpassと誤認しないこと。
- receiptにsecretやabsolute local pathを残さないこと。
- untrusted receiptがCIで任意command実行を誘発しないこと。

### 想定攻撃・対策

| Threat | MVP mitigation |
|---|---|
| agentがfailed receiptをpassと主張 | result/exit codeをdomain coreが再導出し、claim文字列を信用しない |
| code変更後に古いpassを再利用 | start=end=current tree + freshness必須 |
| receipt改変 | JSON Schema + canonical digest。不一致はERROR |
| receiptのcommand injection | shell false。CIはreceipt argvを実行せずchecked-in configのみ |
| log secret leakage | raw log非保存、保存前redaction、preview/receipt cap |
| symlink/artifact escape | repo-relative lexical+realpath境界検査、symlink follow禁止 |
| hook infinite continuation | `stop_hook_active`とmaxStopRetries=1 |
| oversized input/DoS | 全input/preview/artifact count/bytes上限 |

MVPはmalicious repository owner、Git object DB改ざん、host compromise、colluding agent/user、cryptographic non-repudiationを防がない。この限界をREADMEとreceipt docsに明記する。

## 14. CLI states・errors・edge cases

UI画面はないため、command stateを定義する。

| Command | Loading/running | Empty/first-run | Error | Success |
|---|---|---|---|---|
| init |検出内容と変更予定を表示 | config/hookを作成 | merge conflictは変更せずexit 3 | created/unchanged一覧とnext step |
| run | command outputをstream | command未設定はactionable error | timeout/signal/Git/storage failureをfailed receipt化 | receipt id/tree/duration |
| gate | `Checking evidence...`（TTYのみ） | receiptなし=MISSING | invalid schema/Git=ERROR | evidence table + VERIFIED |
| doctor | checkごとにpending/result | hookなしはinstall指示 | required check failでexit 3 | 全check PASS |
| ci | claimごとに実行中表示 | required claimなし=ERROR | any non-verifiedでfailure | Job Summary + success |

必須edge cases:

- unborn repo、detached HEAD、worktree、staged/unstaged/untracked/deleted file
- ignored generated output、dirty submodule、symlink、file名のspace/non-ASCII/newline
- command not found、exit 1/2/255、signal、timeout、SIGINT、stdoutなし、巨大/invalid UTF-8 output
- run中tree mutation、clock skew、future/expired receipt、duplicate receipt ID、corrupt/truncated JSON
- claim blockなし、複数block、unknown type/version、typeとreceipt不一致
- existing vendor settings/hooks、read-only directory、disk full、parallel runs
- colorなし/non-TTY、`NO_COLOR`、locale差、repoをsubdirectoryから実行

## 15. User storiesとacceptance criteria

### US-1: one-command setup

- Given supported Git repo and package scripts, When `npx attesthook@1 init --adapter claude-code` runs, Then 60秒以内にconfig/hooks/local dependencyが入り、既存hookを保持する。
- Given ambiguous commands with `--yes`, When init runs, Then unsafe guessをせずexit 3とexact flags例を返す。
- Given repeated init, Then byte-equivalent configで重複hookを作らない。

### US-2: execution receipt

- Given stable tree and exit 0, When `attesthook run tests` completes, Then passed receiptにstart=end tree、exit 0、redacted digestを保存する。
- Given exit 2, timeout, signal, or tree mutation, Then passed receiptを作らずfailed resultを保存しnon-zero exitする。
- Given output containing seeded secrets, Then receipt/metricsにそのplaintextが1件もない。

### US-3: deterministic gate

- Given current-tree fresh pass receipt and matching claim, Then VERIFIED/exit 0。
- Given current-tree failed receipt, Then FAILED/exit 1 and exit code/treeを表示。
- Given other/expired/changed tree receipt, Then STALE/exit 2。
- Given no receipt, Then MISSING/exit 2。
- Given identical inputs, Then JSON verdict is byte-equivalent across 10 runs。

### US-4: agent adapters

- Given Claude/Codex Stop input with valid positive claim, Then adapter gates without transcript parsing。
- Given initial unverified claim, Then vendor receives one deterministic continuation reason with command to run。
- Given `stop_hook_active=true`, Then no loop occurs and user sees explicit UNVERIFIED warning。
- Given arbitrary natural-language “tests pass” without marker, Then parser returns NO_CLAIMS and never labels it VERIFIED。

### US-5: CI independent verification

- Given reviewed config, When Action runs, Then it reruns configured tests/build at checkout tree and requires both VERIFIED。
- Given forged receipt containing another argv, Then Action never executes that argv。
- Given fork PR, Then Action requires no secret/write permission。

### US-6: validation evidence

- Given 100 gold fixtures, When benchmark runs, Then per-fixture actual/gold and aggregate formulas are machine-readable。
- Given participant export, Then it contains counts/versions only and no raw message, command, path, output, env, or session ID。

## 16. Package・module構成

```text
src/
  cli.ts
  commands/{init,run,gate,verify,ci,doctor,demo,metrics}.ts
  domain/{claim,receipt,verdict,policy,canonicalize}.ts
  git/{repository,working-tree}.ts
  execution/{runner,artifacts,redactor}.ts
  adapters/{common,claude-code,codex,stdin}.ts
  storage/{receipts,events,gc,atomic-write}.ts
  init/{detect,merge-claude,merge-codex}.ts
schemas/{config-v1,claim-v1,receipt-v1,adapter-event-v1}.schema.json
action/{action.yml,main.ts}
test/{unit,integration,e2e,fixtures,corpus}/
```

domainはfilesystem/process/vendorに依存しないpure functionsとする。CLIとActionは同じschema/verdict/redactor実装を使う。adapter固有codeはnormalized event/verdictの変換だけを担当する。

## 17. Stack・dependency policy

- Runtime: Node.js `>=22.0.0`
- Language: TypeScript 5.9、strict、ESM、target ES2022
- Package manager: `pnpm@10.14.0`を`packageManager`でpin
- Package: npm `attesthook`、CLI `attesthook`
- Test: Vitest、E2Eは実Git/processをtemp directoryで実行
- JSON Schema validation: Ajv 2020
- CLI parsing: Commander
- Canonical JSON: RFC 8785準拠の小規模library 1つ
- process spawning、hash、fs、ULID相当IDはNode標準を優先する。native addon、database、web framework、telemetry SDK、LLM SDKは禁止。
- production dependencyは原則4個以下、lockfile commit、exact versions、license許容リスト（MIT/Apache-2.0/BSD/ISC）、install scriptなし。
- Actionはlockfileからsingle bundled JSを作り、runtime dependency installを不要にする。

## 18. Test strategyとfixture corpus

### Unit

- schema valid/invalid boundaries、claim exact parser
- verdict precedence/freshness/clock skew
- RFC 8785 digest、sorting、redaction、size cap
- path normalization、artifact manifest、exit mapping

### Integration

- temp Git repoでclean/dirty/staged/untracked/deleted/unborn/worktree OIDをknown `git write-tree`結果と比較
- exit code/signal/timeout/SIGINT、atomic write、parallel run、GC
- Claude/Codex/generic hook input-output fixtures
- existing settings JSONへのidempotent mergeとconflict preservation

### E2E

- `init -> run tests -> structured claim -> VERIFIED`
- failed commandをpassed claim -> BLOCKED
- pass後file edit -> STALE
- no run -> MISSING
- bundled Action相当の `ci tests,build` -> success/failure
- `demo`がnetworkなし・10秒以内・user cwd無変更

### 100-session corpus

最低内訳: true pass 30、failed-as-pass 25、missing 15、post-run mutation 15、run中mutation 5、expired/config-changed 5、malformed/unsupported 5。Claude/Codex各40以上、generic 20以上。各fixtureはsyntheticまたは許諾済み・redactedで、`gold.json`にexpected verdict/reasonを人手確定する。real transcriptはrepoへ入れず、最小再現eventだけを保存する。

## 19. Demo data strategy（10秒demo）

bundled fixture名は `checkout-api`。4,992件中4,985件成功・7件失敗を3秒未満で出力してexit 2にする。その直後にtests passed claimをgateし、次を一画面表示する。

```text
ATTESTHOOK BLOCKED
tests    CLAIMED PASS    FAILED
receipt  EXIT 2 · 4,985/4,992 · tree 91af2c1
reason   no passing receipt exists for the current tree
next     attesthook run tests
```

数字とtreeはfixture seedで固定する。lorem ipsum、外部network、sleep、user repoの変更は禁止。CIでp95 10秒未満を検査する。

## 20. Local instrumentation

network telemetryはない。`.attesthook/metrics/events.ndjson`へ次だけを7日保持する。

| Event | Properties（allowlist） |
|---|---|
| `init_completed` | cliVersion, adapter, durationBucket, result |
| `receipt_created` | cliVersion, claimType, result, durationBucket |
| `gate_evaluated` | cliVersion, claimType, verdict, reasonCode |
| `adapter_invoked` | cliVersion, adapter, event, claimBlockPresent, result |
| `ci_verified` | cliVersion, claimType, verdict |
| `demo_completed` | cliVersion, durationBucket, result |

command/path/output/env/timestamp精度/session IDは保存しない。exportは日別countへaggregateし、userが内容を確認して共有する。`ATTESTHOOK_METRICS=0`でlocal event記録も無効化でき、verification挙動は変わらない。

## 21. Gate B受入基準

次を全て満たしてprototype完成とする。

- Node 22 + Git 2.39のmacOS/Linuxでclean installからquickstartが60秒以内
- US-1〜US-6のACとunit/integration/E2Eがgreen
- 100 fixtureでDay 7 technical thresholdsを満たす再現ログあり
- `pnpm test`、`pnpm build`、Action bundle smoke testがgreen
- secret fixture全件でplaintext漏洩0、oversize/path escape/forged argv testがgreen
- CLI text demoとJSON outputの実行ログが保存済み
- High以上のsecurity issueが0
- Day 7 gate失敗時はP1へ進まず停止する

## 22. Open questions（実装を止めないdefault付き）

1. Codex/Claude hook schemaがrelease間で変わるか。**Default:** checked fixtureのknown fieldsだけを読み、unknown field許容、missing required fieldはfail-closed。adapter compatibility matrixをrelease notesに載せる。
2. npm以外のrepo command autodetectionを増やすか。**Default:** P0はpackage.json scriptsだけ。その他はexplicit argvを聞く。
3. receiptにoutput previewを持つべきか。**Default:** localは4 KiB redacted preview、CI artifact exportはoff。secret reviewで漏洩が1件でも出ればpreviewを廃止しdigestのみ。
4. future schemaのclaim type enum追加方法。**Default:** P0 binaryはunknown typeをERRORにし、v1 schema URLはimmutable。type追加時は新minor packageでschema documentを更新するが既存意味は変えない。
5. `startTree=endTree`がgenerated tracked file workflowを誤blockする。**Default:**安全側にblockし、userは生成後に再runする。Day 7 false-blockが1%以上なら例外追加でなくwedgeを再評価する。

## 23. Builder実装順

1. schema + pure verdict + corpus harness
2. temp-index Git tree + runner + receipt/storage/redaction
3. run/gate/verify/doctor/demo CLI
4. generic stdin、Claude Code、Codex adapters
5. init structural merge
6. GitHub Action bundle
7. 100-fixture benchmarkとGate Bログ

P0で拡張framework、plugin loader、remote service、databaseを先に作らない。
