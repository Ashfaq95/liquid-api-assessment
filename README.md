# Liquid API Assessment

API tests for the public Blockstream Liquid mainnet API, written in TypeScript with Playwright.

- 10 automated tests in `tests/api/`
- Manual testing notes, evidence and findings: [docs/manual-testing.md](docs/manual-testing.md)

## Getting started

Needs Node.js 22.18+ and internet access. No API key, wallet, local node or browser is needed.

```bash
git clone https://github.com/Ashfaq95/liquid-api-assessment.git
cd liquid-api-assessment
npm ci
cp .env.example .env     # then replace every <placeholder> with a real value
npm test
```

| Command | What it does |
|---|---|
| `npm test` | Runs all tests against the live API |
| `npm run typecheck` | Runs `tsc --noEmit` |
| `npm run test:report` | Opens the HTML report (stop with Ctrl+C) |
| `npm run test:run -- <name>` | Runs a spec or suite from the registry (see below) |
| `npx playwright test -g "visible outputs"` | Runs tests matching a name |

Tested on macOS with Node 25.9.0, TypeScript 7.0.2 and @playwright/test 1.65.2. Windows should work but is untested.

## Running specs and suites

Specs and suites are named in `src/config/test-api.registry.ts`. Add a spec to `apiSpecs`, then list it in any suite in `apiSuites`.

```bash
npm run test:run -- tipHeight            # one spec
npm run test:run -- block transaction    # several names
npm run test:run -- negativeSuit         # a suite
```

Specs: `block`, `transaction`, `tipHeight`, `errorResponses`. Suites: `blocks`, `transactions`, `negativeSuit`, `regression` (all specs). An unknown name stops the run and lists the available ones.

## Configuration

Settings are read from `.env` by `src/config/config.ts`. `.env` is git-ignored; `.env.example` shows what each value should look like. A missing or invalid value stops the run with a clear error.

| Variable | Meaning |
|---|---|
| `LIQUID_API_BASE_URL` | API base URL |
| `API_TIMEOUT_MS` | Time limit for one HTTP attempt |
| `API_MAX_RETRIES` | Extra attempts, only for network errors, timeouts and 502/503/504 |
| `API_RETRY_DELAY_MS` | Wait before a retry, multiplied by the attempt number |
| `API_MAX_RETRY_AFTER_MS` | Longest `Retry-After` the tests will wait for |
| `TEST_TIMEOUT_MS` | Time limit for a whole test |
| `TEST_BLOCK_HEIGHT`, `TEST_BLOCK_HASH`, `TEST_TXID` | Test data (a historical block and a confidential transaction) |

A variable set in the shell wins over `.env`:

```bash
API_TIMEOUT_MS=30000 API_MAX_RETRIES=1 npm test                 # macOS / Linux
```
```powershell
$env:API_TIMEOUT_MS="30000"; npm test                           # Windows PowerShell
```

## Project structure

```
src/
├── http-clients/        one folder per endpoint (asset, block, block-height,
│                        block-txids, tip-height, transaction, transaction-status)
│   └── block-height/
│       ├── block-height.client.ts    calls the endpoint
│       ├── block-height.service.ts   loads and reads the response
│       └── block-height.type.ts      response shape
├── core/
│   ├── base.service.ts   shared by every service
│   └── http-client.ts    the only place that sends requests
└── config/
    ├── config.ts             reads .env
    ├── test-data.ts          test data, expected messages and formats
    ├── summary-reporter.ts   writes docs/test-report-summary.md
    └── test-api.registry.ts  named specs and suites
tests/api/                block, error-responses, tip-height, transaction specs
scripts/run-tests.mts     runs specs or suites by name
docs/                     manual testing notes, evidence, run summary
```

`reports/` and `test-results/` are created by each run and are git-ignored.

## How it works

Each endpoint has a client, a service and a type. Specs only talk to services and never build URLs or parse JSON:

```ts
const blockService = await new BlockService(request).init(historicalBlock.hash);

expect(blockService.getStatusCode(), blockService.getResponseSummary()).toBe(200);
expect(blockService.getHeight()).toBe(historicalBlock.height);
```

- **Services** load a response with `init()` (which returns the service) and expose small getters such as `getHeight()`. All extend `BaseService`, which adds `getStatusCode()`, `getContentType()`, `getBodyText()` and `getResponseSummary()`.
- **Clients** send every request through `src/core/http-client.ts`, so timeouts, retries, logging and caching live in one place.
- **Caching:** data that can't change (block by hash, its txids, a transaction) is reused within a run. The tip height, transaction status and error responses are never cached. Each test still fetches what it needs, so any test can run alone.
- **Logging:** one console line per response, and the full request and response is attached to the HTML report.
- **Hidden amounts:** `TransactionService` splits outputs into visible (`value` and `asset`) and hidden (commitments only). `getOutputValue(index)` returns `undefined` for a hidden output, never `0`.

### Failures

| Kind | Cause | Result |
|---|---|---|
| Wrong data | Unexpected status or body, including 400, 404 and 500 | Normal assertion error with the response |
| Service failure | Network error, timeout, or 502/503/504 that outlasts the retries; a 429 fails at once | `ServiceFailureError`, message starts with `[SERVICE FAILURE]` |

The summary report counts the two kinds separately. Playwright's own retries are 0, so a failure is never hidden by a re-run.

### Timeouts and retries

- Retries cover network errors, timeouts and 502/503/504. A `Retry-After` within the limit is used as the wait.
- 4xx and 500 are real answers and are not retried. A 429 is not retried either.
- Tests run with one worker to keep traffic low and share the cache.

## Coverage

| # | Test | File | Endpoint |
|---|---|---|---|
| 1 | Block hash for a block height | `block.spec.ts` | `/block-height/{height}` |
| 2 | Block details for a block hash | `block.spec.ts` | `/block/{hash}` |
| 3 | Unique block txids matching `tx_count` | `block.spec.ts` | `/block/{hash}/txids` |
| 4 | Transaction for a txid | `transaction.spec.ts` | `/tx/{txid}` |
| 5 | Visible vs hidden Liquid outputs | `transaction.spec.ts` | `/tx/{txid}` |
| 6 | Transaction confirmed in its block | `transaction.spec.ts` | `/tx/{txid}/status` |
| 7 | 400 for malformed hash, txid and height | `error-responses.spec.ts` | `/block/…`, `/tx/…`, `/block-height/…` |
| 8 | 404 for a txid that doesn't exist | `error-responses.spec.ts` | `/tx/{missing txid}` |
| 9 | 404 for an unknown asset ID | `error-responses.spec.ts` | `/asset/{unknown id}` |
| 10 | Tip height is a positive whole number | `tip-height.spec.ts` | `/blocks/tip/height` |

## Test data

Fixtures were checked against the live API on 6 Dec 2026.

- The block, its hash and the confidential transaction come from the brief and are set in `.env`. Confirmed history doesn't change, so results are repeatable.
- The tip height changes with every block, so it's only checked for format.
- The missing txid is the real txid with its last character changed from `7` to `8`: still valid hex, but no such transaction. All zeros was avoided because the null hash has a special meaning.
- The unknown asset ID is 64 ones. It's well-formed but not a real asset.

## Negative cases

A badly formatted input should get 400 (it can't be parsed), and a well-formed ID that doesn't exist should get 404. Tests 7 and 8 check both sides.

API.md documents only one error ("An unknown local asset returns HTTP 404"), which test 9 covers. The other status codes and messages (`Invalid hex string`, `Invalid number`, `Transaction not found`, `Asset id not found`) come from manual testing and are asserted as current behaviour. A 500 for bad input counts as a defect.

Nothing is mocked. If the service is down, the summary shows service failures, meaning those checks weren't verified live.

## Latest run

2026-12-07 on Node 25.9.0, Playwright 1.65.2, macOS: **10 passed, 0 failed, 0 skipped** in 9.1 s, with no service failures. Details are in [docs/test-report-summary.md](docs/test-report-summary.md), which `npm test` rewrites on every run.

Manual testing [findings](docs/manual-testing.md#6-findings):

- **DEF-01:** misleading error message for valid hex of the wrong length
- **DOC-01:** API.md says blocks have `proof`, but the API returns `ext`
- **HYP-01:** the tip height may be up to 10 seconds old because of caching

## Known limitations

- Depends on the live service; nothing is mocked.
- Covers one block and one confidential transaction. Peg-ins, asset issuance, coinbase and fully visible transactions are not covered.
- Responses are checked field by field, not against a full JSON schema.
- Error messages aren't documented, so the exact-text checks may need updating if the wording changes.
- The cache is in memory and lasts for one run.
- Verified on macOS only.

## Next steps

- Tag tests (`@smoke`, `@negative`) so subsets can be run

## Reused code and AI assistance

No code was reused. The only packages are `@playwright/test`, `typescript`, `dotenv` and `@types/node`.

Claude Code (Anthropic) was used. How I checked its output:

- `npm run typecheck` and the full suite pass against the live API, including from a clean `npm ci` copy.
- A single test passes on its own, so tests don't depend on each other.
- Failure handling was checked on purpose: an unreachable host gives a service failure, and pointing at the Bitcoin API gives an assertion failure. A local server returning 503 then 200 was retried and passed, and one returning 429 stopped after one request.
- Every excerpt in the manual testing notes was compared with the saved evidence.
- I read and reviewed all the code before submitting it.
