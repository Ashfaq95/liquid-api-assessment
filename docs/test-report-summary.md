# Latest Test Run Summary

_Generated automatically by `npm test` (src/config/summary-reporter.ts)._

| Item | Value |
|---|---|
| Run started | 2026-12-08 23:30:23 UTC+06:00 (Asia/Dhaka) |
| Duration | 4.1 s |
| Overall result | **PASSED** |
| Base URL | `https://blockstream.info/liquid/api` |
| Environment | Node v25.9.0, Playwright 1.65.2, Darwin 25.6.0 (arm64) |

| Total | Passed | Failed: assertion | Failed: service | Timed out | Skipped |
|---|---|---|---|---|---|
| 3 | 3 | 0 | 0 | 0 | 0 |

## Tests

| # | File | Test | Result | Duration |
|---|---|---|---|---|
| 1 | `tests/api/error-responses.spec.ts` | should return 400 for a badly formatted block hash, transaction ID and block height | passed | 1532 ms |
| 2 | `tests/api/error-responses.spec.ts` | should return 404 for a transaction ID that does not exist | passed | 807 ms |
| 3 | `tests/api/error-responses.spec.ts` | should return 404 for an unknown asset ID | passed | 1204 ms |
