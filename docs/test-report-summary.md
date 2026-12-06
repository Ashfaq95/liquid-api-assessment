# Latest Test Run Summary

_Generated automatically by `npm test` (src/summary-reporter.ts)._

| Item | Value |
|---|---|
| Run started | 2026-12-06 23:59:55 UTC+06:00 (Asia/Dhaka) |
| Duration | 8.4 s |
| Overall result | **PASSED** |
| Base URL | `https://blockstream.info/liquid/api` |
| Environment | Node v25.9.0, Playwright 1.65.2, Darwin 25.6.0 (arm64) |

| Total | Passed | Failed: assertion | Failed: service | Timed out | Skipped |
|---|---|---|---|---|---|
| 10 | 10 | 0 | 0 | 0 | 0 |

## Tests

| # | File | Test | Result | Duration |
|---|---|---|---|---|
| 1 | `tests/integration/block.spec.ts` | Block lookup: height 3000009 returns the expected block hash as plain text | passed | 838 ms |
| 2 | `tests/integration/block.spec.ts` | Block details: id, height, tx_count and selected field types are correct | passed | 904 ms |
| 3 | `tests/integration/block.spec.ts` | Transactions: block txids are unique 64-hex IDs and match tx_count | passed | 850 ms |
| 4 | `tests/integration/chain-tip.spec.ts` | Changing data: tip height is a positive whole number, never compared with a fixed value | passed | 903 ms |
| 5 | `tests/integration/error-responses.spec.ts` | Malformed inputs: badly formatted hash, txid and height are rejected with 400 | passed | 1417 ms |
| 6 | `tests/integration/error-responses.spec.ts` | Missing resource: a well-formed txid that does not exist returns 404 | passed | 772 ms |
| 7 | `tests/integration/error-responses.spec.ts` | Documented error: an unknown asset ID returns 404, as stated in API.md | passed | 780 ms |
| 8 | `tests/integration/transaction.spec.ts` | Transaction lookup: txid matches and the transaction is in the historical block | passed | 787 ms |
| 9 | `tests/integration/transaction.spec.ts` | Liquid outputs: visible outputs show value and asset, hidden outputs show only commitments | passed | 8 ms |
| 10 | `tests/integration/transaction.spec.ts` | Confirmation: transaction is confirmed in block 3000009 | passed | 772 ms |
