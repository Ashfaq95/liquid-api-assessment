# Liquid API Assessment

API tests for the public Blockstream Liquid mainnet API (`https://blockstream.info/liquid/api`), written in TypeScript with Playwright.

There are two parts:

- 10 automated tests in `tests/integration/` covering the scenarios from the brief
- manual testing notes, saved evidence and findings in [docs/manual-testing.md](docs/manual-testing.md)

## Getting started

You need Node.js 20 or newer and internet access to blockstream.info. No API key, wallet or local node is needed. Playwright is only used as an API test runner, so there's no browser to download either.

```bash
git clone https://github.com/Ashfaq95/liquid-api-assessment.git
cd liquid-api-assessment
npm ci
npm run typecheck
npm test
npm run test:report
```

`npm ci` installs the exact versions from `package-lock.json`. `npm run typecheck` runs `tsc --noEmit`. `npm test` runs all tests against the live API. `npm run test:report` opens the HTML report in the browser (stop it with Ctrl+C).

To run a single test by name, or a single file:

```bash
npx playwright test -g "Liquid outputs"
```

```bash
npx playwright test tests/integration/block.spec.ts
```

## Tools and versions

I used TypeScript because the brief prefers it, and Playwright Test because it gives an HTTP client, test steps, soft assertions and an HTML report in one package.

| Tool | Version |
|---|---|
| Node.js | 25.9.0 (`package.json` requires 20 or newer) |
| npm | 11.12.1 |
| TypeScript | 7.0.2 |
| @playwright/test | 1.65.2 |
| dotenv | 18.0.10 |
| @types/node | 22.20.7 |

Tested on macOS 26.7.3. The GitHub Actions workflow in `.github/workflows/api-tests.yml` runs the same steps on Ubuntu with Node 24 once the repo is pushed. Windows should work since there are no shell scripts, but I haven't tried it.

## Configuration

Settings live in `.env` in the project root and are loaded by `src/config.ts`. The file only holds non-secret test settings, so it's committed on purpose and a fresh clone runs without any setup. If a value is missing or invalid, the run stops with a clear error.

| Variable | Default | Meaning |
|---|---|---|
| `LIQUID_API_BASE_URL` | `https://blockstream.info/liquid/api` | API base URL |
| `API_TIMEOUT_MS` | `15000` | Time limit for one HTTP attempt |
| `API_MAX_RETRIES` | `2` | Extra attempts, only for network errors, timeouts and 502/503/504 |
| `API_RETRY_DELAY_MS` | `1000` | Wait before a retry, multiplied by the attempt number |
| `API_MAX_RETRY_AFTER_MS` | `10000` | Longest `Retry-After` the tests will wait for |
| `TEST_TIMEOUT_MS` | `120000` | Time limit for a whole test |

A variable set in the shell wins over `.env`, so you can change a single run without editing the file:

```bash
API_TIMEOUT_MS=30000 API_MAX_RETRIES=1 npm test
```

In Windows PowerShell:

```powershell
$env:API_TIMEOUT_MS="30000"; npm test
```

The test data (block height, hash, txid) isn't environment configuration, so it stays in `src/test-data.ts`.

## Project structure

```
liquid-api-assessment/
├── src/
│   ├── http-clients/
│   │   ├── asset/
│   │   ├── block/
│   │   ├── block-height/
│   │   │   ├── block-height.client.ts
│   │   │   ├── block-height.service.ts
│   │   │   └── block-height.type.ts
│   │   ├── block-txids/
│   │   ├── tip-height/
│   │   ├── transaction/
│   │   └── transaction-status/
│   ├── core/
│   │   ├── base.service.ts
│   │   └── http-client.ts
│   ├── config.ts
│   ├── summary-reporter.ts
│   └── test-data.ts
├── tests/integration/
│   ├── block.spec.ts
│   ├── error-responses.spec.ts
│   ├── tip-height.spec.ts
│   └── transaction.spec.ts
├── docs/
│   ├── evidence/
│   ├── manual-testing.md
│   └── test-report-summary.md
├── .github/workflows/api-tests.yml
├── .env
├── playwright.config.ts
├── tsconfig.json
└── package.json
```

`reports/` and `test-results/` are created by each run and are git-ignored.

## How it works

The framework follows the page object idea, applied to API endpoints. Each endpoint has its own folder under `src/http-clients/` with three files:

- `*.client.ts` calls the endpoint and returns the response
- `*.service.ts` loads the response with `init()` and has small methods to read it, such as `getHeight()` or `getHiddenOutputs()`
- `*.type.ts` describes the shape of the response

Specs only talk to services. They never build URLs or parse JSON themselves:

```ts
const blockService = new BlockService(request);
await blockService.init(historicalBlock.hash);

expect(blockService.getStatusCode(), blockService.getResponseSummary()).toBe(200);
expect(blockService.getHeight()).toBe(historicalBlock.height);
```

Every service extends `BaseService` (`src/core/base.service.ts`), which gives it `getStatusCode()`, `getContentType()`, `getBodyText()` and `getResponseSummary()`. Every client sends its request through `src/core/http-client.ts`, so timeouts, retries, logging and caching are handled in one place. The specs use Playwright's built-in `request` fixture, so there's no custom fixture.

### Reusing stable lookups

Data that can't change (a block by hash, its txids, a transaction by txid) is cached after the first successful response and reused by later tests in the same run. The tip height, the transaction status and error responses are never cached. Nothing is polled, and each test sends each request once. Every test still fetches what it needs itself, so any test can be run on its own.

### Logging

Each response is printed as one console line, for example `[api] GET .../block/641d... -> 200 (259 ms, reused from cache)`. The full request and response (URL, status, headers, body) is also attached to the HTML report as JSON.

### Service failures vs wrong data

If the API answers with wrong data or an unexpected status (including 400, 404 and 500), the test fails with a normal assertion error that includes the response.

If the service itself is the problem, the test fails with a `ServiceFailureError` whose message starts with `[SERVICE FAILURE]`. That happens for network errors, timeouts and 502/503/504 that still fail after the retries, and straight away for a 429.

The summary report counts the two kinds in separate columns. Playwright's own retries are set to 0, so an assertion failure is never hidden by a re-run.

### Timeouts and retries

- Each request gets 15 seconds. The API normally answers in under a second, so this only catches a stuck connection.
- Network errors, timeouts and 502/503/504 are retried up to 2 times, waiting 1 second and then 2 seconds. If the service sends `Retry-After` of up to 10 seconds, that wait is used instead. A longer one stops the request.
- 4xx and 500 responses are not retried, because they are real answers to assert on. A 429 isn't retried either, since it means "slow down".
- Each test gets 120 seconds in total, which is enough for a few requests with retries.
- Tests run with a single worker to keep traffic low and share the cache.

### Hidden amounts

`TransactionService` splits outputs into `getVisibleOutputs()` (with `value` and `asset`) and `getHiddenOutputs()` (with commitments only). `getOutputValue(index)` returns `undefined` for a hidden output, never `0`. The Liquid outputs test also checks that hidden outputs have no `value` field at all.

## Coverage

| # | Area | File | Endpoint | What is checked |
|---|---|---|---|---|
| 1 | Block lookup | `block.spec.ts` | `/block-height/3000009` | 200, plain text, 64 hex characters, matches the block hash |
| 2 | Block details | `block.spec.ts` | `/block/{hash}` | `id`, `height` 3000009, `tx_count` 3, `timestamp`/`size`/`weight` are whole numbers |
| 3 | Transactions | `block.spec.ts` | `/block/{hash}/txids` | Unique 64-hex IDs, count matches the block's `tx_count` |
| 4 | Transaction lookup | `transaction.spec.ts` | `/tx/{txid}` | `txid` matches and is in the block's list, `vin`/`vout` are arrays, selected field types |
| 5 | Liquid outputs | `transaction.spec.ts` | `/tx/{txid}` | Visible outputs have `value` and `asset`, hidden outputs only have commitments and no `value` |
| 6 | Confirmation | `transaction.spec.ts` | `/tx/{txid}/status` | `confirmed` is true, `block_height` 3000009, `block_hash` matches |
| 7 | Malformed inputs | `error-responses.spec.ts` | `/block/not-a-valid-hash`, `/tx/not-a-valid-txid`, `/block-height/abc` | 400 and the error message, as 3 steps with soft assertions |
| 8 | Missing resource | `error-responses.spec.ts` | `/tx/{missing txid}` | 404 `Transaction not found` |
| 9 | Documented error | `error-responses.spec.ts` | `/asset/{unknown asset id}` | 404, as stated in API.md |
| 10 | Changing data | `tip-height.spec.ts` | `/blocks/tip/height` | 200, plain text, a positive whole number, no fixed value |

## Test data

All fixtures are in `src/test-data.ts` and were checked against the live API on 6 Dec 2026.

- Block 3000009, its hash and the confidential transaction come from the brief. Confirmed history doesn't change, so the results are repeatable. No Bitcoin fixtures are used.
- The tip height changes with every new block, so it's only checked for format, never against a fixed number.
- The missing txid is the real txid with its last character changed from `7` to `8`. It's still a valid 64-character hex ID, so the API has to look it up, but no such transaction exists. I avoided all zeros because the null hash has a special meaning in Bitcoin-style chains.
- The unknown asset ID is 64 ones (`111...1`). It's well-formed but not a real asset.

## Negative cases

The expected behaviour I assert on: a badly formatted input gets 400 because the server can't parse it, and a well-formed ID that doesn't exist gets 404 because it was looked up and not found. Tests 7 and 8 check both sides of that difference.

API.md only documents one error: "An unknown local asset returns HTTP 404". Test 9 is based on that. The other status codes and the plain-text messages (`Invalid hex string`, `Invalid number`, `Transaction not found`, `Asset id not found`) come from manual testing, so the tests assert them as the current behaviour. If the wording changes, the test fails and shows the new response.

A 500 for bad input is treated as a defect. It fails as an assertion failure, not a service failure.

## Public service failures

The tests only send ordinary low-volume requests, one test at a time. Short outages are retried as described above. If they don't clear, the test fails as a service failure with the time in the message. A 429 stops the test straight away and reports the `Retry-After` value.

Nothing is mocked. Every result is a live API result, and if the service is down the summary shows service failures, which means those checks weren't verified live.

## Latest run

Started 2026-12-07 23:24:48 UTC+06:00 (Asia/Dhaka) on Node v25.9.0, Playwright 1.65.2 and macOS (Darwin 25.6.0).

10 passed, 0 failed, 0 skipped, in 9.1 seconds. There were no assertion failures and no service failures.

The full summary is in [docs/test-report-summary.md](docs/test-report-summary.md). `npm test` rewrites it on every run, so run the full suite before committing.

Manual testing notes are in [docs/manual-testing.md](docs/manual-testing.md), with the saved responses in [docs/evidence/](docs/evidence/). The [findings](docs/manual-testing.md#6-findings) are:

- DEF-01: misleading error message for valid hex of the wrong length
- DOC-01: API.md says blocks have `proof`, but the API returns `ext`
- HYP-01: the tip height may be up to 10 seconds old because of caching

## Known limitations

- The tests depend on the live service. If it's down they report service failures, because nothing is mocked.
- Only one block and one confidential transaction are covered. Peg-ins, asset issuance, coinbase and fully visible transactions are not.
- Responses are checked field by field, not against a full JSON schema.
- The error messages aren't documented, so the exact-text checks may need updating if the API changes its wording.
- The cache is in memory and only lasts for one run.
- So far it has only been verified on macOS. The CI workflow will run once the repo is on GitHub.

## Next steps

- Tag tests (`@smoke`, `@negative`) so subsets can be run
- Add a scheduled daily CI run to catch API changes early

## Reused code and AI assistance

No code was reused. The only packages are `@playwright/test`, `typescript`, `dotenv` and `@types/node`.

Claude Code (Anthropic) was used. This is how I checked what it produced:

- `npm run typecheck` and the full suite pass against the live API, including from a clean copy installed with `npm ci`.
- I ran a single test on its own to make sure the tests don't depend on each other.
- I checked the failure handling on purpose. An unreachable host shows up as a service failure, and pointing the tests at the Bitcoin API (wrong data) shows up as an assertion failure. A local stand-in server returning 503 and then 200 was retried and passed, and the same server returning 429 stopped after one request.
- Every excerpt in the manual testing notes was compared with the saved evidence files.
- I read and reviewed all the code before submitting it.
