# Latest Test Run Summary

_Generated automatically by `npm test` (src/summary-reporter.ts)._

| Item | Value |
|---|---|
| Run started | 2026-12-06 23:28:34 UTC+06:00 (Asia/Dhaka) |
| Duration | 8.1 s |
| Overall result | **PASSED** |
| Base URL | `https://blockstream.info/liquid/api` |
| Environment | Node v25.9.0, Playwright 1.65.2, Darwin 25.6.0 (arm64) |

| Total | Passed | Failed: assertion | Failed: service | Timed out | Skipped |
|---|---|---|---|---|---|
| 10 | 10 | 0 | 0 | 0 | 0 |

## Tests

| # | File | Test | Result | Duration |
|---|---|---|---|---|
| 1 | `tests/block.spec.ts` | Block lookup: height 3000009 returns the expected block hash as plain text | passed | 801 ms |
| 2 | `tests/block.spec.ts` | Block details: id, height, tx_count and selected field types are correct | passed | 789 ms |
| 3 | `tests/block.spec.ts` | Transactions: block txids are unique 64-hex IDs and match tx_count | passed | 785 ms |
| 4 | `tests/chain-tip.spec.ts` | Changing data: tip height is a positive whole number, never compared with a fixed value | passed | 788 ms |
| 5 | `tests/error-responses.spec.ts` | Malformed inputs: badly formatted hash, txid and height are rejected with 400 | passed | 1293 ms |
| 6 | `tests/error-responses.spec.ts` | Missing resource: a well-formed txid that does not exist returns 404 | passed | 784 ms |
| 7 | `tests/error-responses.spec.ts` | Documented error: an unknown asset ID returns 404, as stated in API.md | passed | 778 ms |
| 8 | `tests/transaction.spec.ts` | Transaction lookup: txid matches and the transaction is in the historical block | passed | 809 ms |
| 9 | `tests/transaction.spec.ts` | Liquid outputs: visible outputs show value and asset, hidden outputs show only commitments | passed | 8 ms |
| 10 | `tests/transaction.spec.ts` | Confirmation: transaction is confirmed in block 3000009 | passed | 850 ms |
