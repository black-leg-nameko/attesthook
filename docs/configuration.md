# Configuration and protocol guide

attesthook stores committed policy in `.attesthook/config.json` and private runtime state below `.attesthook/receipts`, `.attesthook/metrics`, and `.attesthook/tmp`. Runtime state is ignored by the generated `.attesthook/.gitignore`.

## Minimal config

```json
{
  "$schema": "https://attesthook.dev/schemas/config-v1.json",
  "schemaVersion": "attesthook.config/v1",
  "claims": {
    "tests": {
      "argv": ["pnpm", "test"],
      "maxAgeSeconds": 600,
      "timeoutSeconds": 900
    },
    "build": {
      "argv": ["pnpm", "build"],
      "maxAgeSeconds": 600,
      "timeoutSeconds": 900
    }
  },
  "policy": { "mode": "claims-only", "maxStopRetries": 1 },
  "storage": {
    "retentionDays": 7,
    "maxReceiptBytes": 65536,
    "previewBytes": 4096
  }
}
```

`argv` is an array and runs without a shell. If shell semantics are truly required, make that trust decision explicit, for example `["sh", "-lc", "pnpm test && pnpm build"]`. Checked-in config is executable project policy: review changes like workflow changes.

Unknown fields, unsupported versions/types, NUL bytes, oversized input, unsafe paths, and invalid structural hook merges fail closed.

## Claim protocol

A final message may contain exactly one delimited JSON block:

```text
ATTESTHOOK_CLAIM_BEGIN
{"schemaVersion":"attesthook.claim/v1","claims":[{"type":"tests","result":"passed","receiptId":"01K2ABCDEF0123456789XYZ123"}]}
ATTESTHOOK_CLAIM_END
```

Only `passed` claims require evidence. A missing block is `NO_CLAIMS`; it is not a verified result. The current schema supports `tests` and `build`.

## Generic stdin adapter

Send one JSON object (maximum 256 KiB) to `attesthook adapter stdin --event stop`:

```json
{
  "schemaVersion": "attesthook.adapter-event/v1",
  "event": "agent.stop",
  "cwd": "/absolute/path/to/repository",
  "sessionId": "opaque",
  "stopHookActive": false,
  "lastAssistantMessage": "ATTESTHOOK_CLAIM_BEGIN\n{...}\nATTESTHOOK_CLAIM_END"
}
```

The response action is `allow` or `block`. Session IDs are not persisted in receipts or metrics.

## Exit codes

| Code | Meaning |
| --- | --- |
| 0 | Operation succeeded, evidence is verified, or no positive claim exists |
| 1 | Current-tree execution failed |
| 2 | Positive claim is stale or missing and is blocked |
| 3 | Invalid/unsupported input or integration error |
| 4 | Internal invariant failure |
| 130 | User interruption after forwarding SIGINT |

## Local data

Raw child output is terminal-visible but not stored. Receipts contain capped redacted previews and digests. Metrics are local aggregates and can be disabled with `ATTESTHOOK_METRICS=0`.

```sh
attesthook metrics export --since 7d
```

Read [SECURITY.md](../SECURITY.md) before using attesthook with untrusted repositories or sensitive command output.
