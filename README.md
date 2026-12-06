# Liquid API Assessment

Automated and manual API tests for the public **Blockstream Liquid mainnet API**
(`https://blockstream.info/liquid/api`), built with **Playwright + TypeScript**.

- **Automated:** 10 focused tests covering block lookup, block details, transactions, a confidential transaction, Liquid outputs, confirmation, malformed and missing inputs, and the changing chain tip.
- **Manual:** exploration notes, evidence and findings in [docs/manual-testing.md](docs/manual-testing.md).

---

## 1. Quick start

```bash
git clone <repository-url>
cd liquid-api-assessment
npm ci
npm run typecheck
npm test
npm run test:report
```

| Command | What it does |
|---|---|
| `npm ci` | Installs the exact dependency versions from `package-lock.json` |
| `npm run typecheck` | Type-checks all TypeScript (`tsc --noEmit`) |
| `npm test` | Runs all tests against the live API and writes the reports |
| `npm run test:report` | Opens the HTML report in your browser. Press `Ctrl+C` to stop it |

**Run one test or one file:**

```bash
npx playwright test -g "Liquid outputs"
npx playwright test tests/block.spec.ts
```

> No browser download is needed. Playwright is used only as an API test runner, so you can skip `npx playwright install`.

---

## 2. Tools, versions and supported OS

| Item | Choice / version | Why |
|---|---|---|
| Language | TypeScript 7.0.2 | Preferred in the brief; types describe the API responses |
| Test runner | @playwright/test 1.65.2 | Built-in HTTP client (`APIRequestContext`), steps, soft assertions and an HTML report in one package |
| Runtime | Node.js 25.9.0, npm 11.12.1 (verified locally) | `package.json` requires Node >= 20. CI is set up for Node 22.x and 24.x |
| Other packages | dotenv 18.0.10, `@types/node` | `dotenv` loads settings from `.env` |

| Operating system | Status |
|---|---|
| macOS 26.7.3 | Verified locally |
| Ubuntu (GitHub Actions) | Workflow included in `.github/workflows/api-tests.yml`. It runs once the repo is pushed |
| Windows | Expected to work (plain Node, no shell scripts), but not verified |

**Prerequisite:** internet access to `blockstream.info`. No API key, wallet or local node is needed.

---

## 3. Configuration

All settings live in the [`.env`](.env) file in the project root. [src/config.ts](src/config.ts) loads it with `dotenv`.
- **Committed on purpose.** The file holds no secrets, so a fresh clone runs without any setup.
- **A missing or invalid value stops the run** with a clear error message.

| Variable | Default in `.env` | Meaning |
|---|---|---|
| `LIQUID_API_BASE_URL` | `https://blockstream.info/liquid/api` | API base URL |
| `API_TIMEOUT_MS` | `15000` | Time limit for one HTTP attempt |
| `API_MAX_RETRIES` | `2` | Extra attempts, for transient service problems only |
| `API_RETRY_DELAY_MS` | `1000` | Wait before a retry, multiplied by the attempt number (1 s, then 2 s) |
| `API_MAX_RETRY_AFTER_MS` | `10000` | The longest `Retry-After` the tests will wait for. A longer one stops the request |
| `TEST_TIMEOUT_MS` | `120000` | Time limit for a whole test |

**To change a setting permanently,** edit `.env`.

**To override it for one run,** set it in the shell; a shell variable wins over `.env`:

```bash
API_TIMEOUT_MS=30000 API_MAX_RETRIES=1 npm test
```

**Windows PowerShell:**

```powershell
$env:API_TIMEOUT_MS="30000"; npm test
```

Test data (block height, hash, txid) is not environment configuration, so it stays in [src/test-data.ts](src/test-data.ts).

---

## 4. Project structure

```
liquid-api-assessment/
├── src/
│   ├── api/                        # one folder per API response, each with 3 files:
│   │   ├── block-height/           #   GET /block-height/:height
│   │   │   ├── block-height.client.ts  #   calls the endpoint and returns the response
│   │   │   ├── block-height.service.ts #   methods that read the response (used by specs)
│   │   │   └── block-height.type.ts    #   the response type
│   │   ├── block/                  #   GET /block/:hash
│   │   ├── block-txids/            #   GET /block/:hash/txids
│   │   ├── transaction/            #   GET /tx/:txid
│   │   ├── transaction-status/     #   GET /tx/:txid/status
│   │   ├── tip-height/             #   GET /blocks/tip/height
│   │   └── asset/                  #   GET /asset/:asset_id
│   ├── core/
│   │   ├── http-client.ts          # sends every request: timeouts, retries, logging, cache
│   │   └── base.service.ts         # shared service methods: status code, content type, body
│   ├── test-data.ts                # fixed Liquid mainnet data, error messages, expected formats
│   ├── config.ts                   # loads and validates the settings from .env
│   └── summary-reporter.ts         # writes docs/test-report-summary.md after each run
├── tests/
│   ├── block.spec.ts               # block lookup, block details, block transactions
│   ├── transaction.spec.ts         # transaction lookup, Liquid outputs, confirmation
│   ├── error-responses.spec.ts     # malformed inputs, missing resource, documented 404
│   └── chain-tip.spec.ts           # changing data (latest height)
├── docs/
│   ├── manual-testing.md           # manual charters, requests, conclusions, findings
│   ├── evidence/                   # saved raw responses from manual testing
│   └── test-report-summary.md      # small summary of the latest automated run
├── .github/workflows/api-tests.yml # CI: typecheck and tests on Node 22 and 24
├── .env                        # settings: base URL, timeouts, retries (loaded by src/config.ts)
├── playwright.config.ts
├── tsconfig.json
└── package.json
```

Generated output (`reports/`, `test-results/`) is git-ignored, because it is bulky and recreated by every run.

---

## 5. How the framework works

**Design pattern: client → service → spec** (the Page Object Model idea applied to an API). Every API response has its own folder with three files:

| File | Job | Example |
|---|---|---|
| `*.client.ts` | Calls the endpoint and returns the raw response | `BlockClient.getBlockApiResponse(hash)` |
| `*.service.ts` | Loads the response once with `init()`, then offers simple methods to read it | `blockService.getHeight()`, `transactionService.getConfidentialOutputs()` |
| `*.type.ts` | The TypeScript type of the response | `BlockApiResponse` |

**Specs only use services.** They never build URLs or parse responses:

```ts
test('Block details ...', async ({ request }) => {
  const blockService = new BlockService(request);
  await blockService.init(historicalBlock.hash);

  expect(blockService.getStatusCode(), blockService.describe()).toBe(200);
  expect(blockService.getHeight()).toBe(historicalBlock.height);
});
```

**Shared code lives in `src/core/`:**
- **`http-client.ts`** is used by every client. It handles timeouts, retries, logging and caching.
- **`base.service.ts`** is extended by every service. It gives `getStatusCode()`, `getContentType()`, `getBodyText()` and `describe()`, which the error tests use.

**No custom fixture is needed.** Specs use Playwright's built-in `request` fixture and pass it to the service.

**Reuse of stable lookups.**
- **Inside a test:** a service loads its response once in `init()`, and all its methods read that same response.
- **Across tests:** data that cannot change (a block by hash, a block's txids, a transaction by txid) is cached by the client after the first successful lookup and reused by later tests in the run.
- **What is never cached:** the chain tip, transaction status, and any error response.
- **No polling.** Each test sends each request at most once.

**Independent tests.** Each test fetches everything it needs itself; the cache only saves a request when the data was already fetched. Any test can run alone, for example with `-g "Liquid outputs"`, which was checked.

**Response logging.** Every response is recorded in two places:
- **one console line,** for example `[api] GET …/block/641d… -> 200 (259 ms, reused from cache)`
- **a JSON attachment in the HTML report,** with the request, status, headers and body

**Error handling: service failures vs invalid data.**

| What happened | How it is reported |
|---|---|
| The API answered with wrong data, or a wrong status (including 400, 404 and 500) | A normal **assertion failure**, with the response in the message |
| Network error or timeout, after retries | `ServiceFailureError` with the prefix **`[SERVICE FAILURE]`** |
| 502 / 503 / 504, after retries | `[SERVICE FAILURE]` |
| 429 rate limit | `[SERVICE FAILURE]` straight away, showing `Retry-After`. No retry |

The summary reporter counts the two kinds separately ("Failed: assertion" and "Failed: service"). Assertion failures are never retried and never converted, because Playwright test retries are set to `0`.

**Timeouts and retries.**

| Setting | Value | Reason |
|---|---|---|
| Per-request timeout | 15 s | The API normally answers in under 1 s; 15 s allows for a slow network without hanging |
| Retries | Up to 2 | Only for network errors, timeouts and 502/503/504, which usually clear up quickly |
| Retry delay | 1 s, then 2 s | A short back-off. If the service sends `Retry-After` (up to 10 s), that value is used instead |
| Not retried | 4xx, 500, 429 | 4xx and 500 are real answers to assert on. 429 means "slow down", so the run stops |
| Test timeout | 120 s | Enough for a test making a few requests, each with retries |
| Workers | 1 | Keeps traffic to the public service low and makes the most of the cache |

**Hidden amounts are never zero.** `TransactionService` (`src/api/transaction/transaction.service.ts`) splits outputs into two groups:
- **`getVisibleOutputs()`:** outputs with `value` and `asset`
- **`getConfidentialOutputs()`:** outputs with commitments only

`getOutputValue(index)` returns `undefined` for a hidden output, never `0`. The test asserts this, and also that hidden outputs have no `value` field at all.

---

## 6. Coverage summary

| # | Area (from the brief) | Test file | Endpoint(s) | Main checks |
|---|---|---|---|---|
| 1 | Block lookup | `block.spec.ts` | `/block-height/3000009` | 200, `text/plain`, 64 hex characters, equals the fixture hash |
| 2 | Block details | `block.spec.ts` | `/block/{hash}` | `id`, `height` 3000009, `tx_count` 3; `timestamp`/`size`/`weight` are positive whole numbers |
| 3 | Transactions | `block.spec.ts` | `/block/{hash}`, `/block/{hash}/txids` | A list of unique 64-hex IDs whose count equals the block's `tx_count` |
| 4 | Transaction lookup | `transaction.spec.ts` | `/tx/{txid}`, `/block/{hash}/txids` | `txid` matches and appears in the block's list; `vin`/`vout` are arrays; field types |
| 5 | Liquid outputs | `transaction.spec.ts` | `/tx/{txid}` | Visible outputs: `value` and `asset`. Hidden outputs: commitments only, no `value`. Fee output equals `fee` |
| 6 | Confirmation | `transaction.spec.ts` | `/tx/{txid}/status` | `confirmed` true, `block_height` 3000009, `block_hash` matches |
| 7 | Malformed inputs | `error-responses.spec.ts` | `/block/not-a-valid-hash`, `/tx/not-a-valid-txid`, `/block-height/abc` | 400, `text/plain`, the observed error text (3 steps with soft assertions) |
| 8 | Missing resource | `error-responses.spec.ts` | `/tx/{well-formed missing txid}` | 404 `Transaction not found` |
| 9 | Documented error | `error-responses.spec.ts` | `/asset/{unknown asset id}` | 404, as documented in API.md |
| 10 | Changing data | `chain-tip.spec.ts` | `/blocks/tip/height` | 200, `text/plain`, a positive whole number, never below the fixture height (no fixed value) |

---

## 7. Test-data strategy

- **Fixed historical data only.** Block 3000009, its hash, and the confidential transaction inside it, all from Liquid mainnet. Confirmed history does not change, so results are repeatable. No Bitcoin fixtures are used.
- **One file holds all the data:** [src/test-data.ts](src/test-data.ts). All values were verified against the live API on 6 Dec 2026.
- **Changing data is never hard-coded.** The chain tip is checked only for format, and against a lower bound (it can never be below the fixture height).
- **Missing txid:** the real txid with its last character changed (`7` → `8`). It is still a valid 64-hex ID, but the chance that it matches a real transaction is effectively zero. All zeros was avoided because the null hash has a special meaning in Bitcoin-style chains.
- **Unknown asset:** `111…1` (64 characters). It is well-formed and not a real asset.

---

## 8. Negative-case assumptions

- **Two rules.** A **badly formatted** input gets **400** (the server cannot parse it). A **well-formed but missing** item gets **404** (it was looked up and not found).
- **What API.md documents.** Only one of these errors is in the docs: "An unknown local asset returns HTTP 404". Test 9 is based on that statement.
- **Everything else is observed behaviour.** The other codes and the plain-text bodies (`Invalid hex string`, `Invalid number`, `Transaction not found`, `Asset id not found`) were recorded during manual testing. The tests assert them as the current behaviour, so if the wording changes, the test fails and shows the new response.
- **A 500 for bad input fails the test.** It is treated as a defect: the test reports an assertion failure, not a service failure.

---

## 9. Handling public-service failures

- **Low volume.** Requests run one test at a time, and each test sends each request at most once.
- **Short outages:** 502/503/504 and network errors are retried up to 2 times with a short delay. If they persist, the test fails as a `[SERVICE FAILURE]`, with the time of the failure in the message.
- **Rate limit (429):** no retry. The test stops and reports `Retry-After`.
- **No mocks.** Every result is a live API result; nothing is replaced with fake data. If the service is down, the summary shows the tests as service failures, which means "not verified live".

---

## 10. Latest execution summary

| Item | Value |
|---|---|
| Run started | 2026-12-06 23:28:34 UTC+06:00 (Asia/Dhaka) |
| Result | **10 passed, 0 failed, 0 skipped** (0 assertion failures, 0 service failures) |
| Duration | 8.1 s |
| Environment | Node v25.9.0, Playwright 1.65.2, macOS (Darwin 25.6.0) |

- **Full summary:** [docs/test-report-summary.md](docs/test-report-summary.md). It is rewritten by every test run, so run the full `npm test` before committing
- **Manual testing notes:** [docs/manual-testing.md](docs/manual-testing.md)
- **Manual evidence:** [docs/evidence/](docs/evidence/)
- **Findings:** [docs/manual-testing.md, section 6](docs/manual-testing.md#6-findings). There are three:
  - **DEF-01:** misleading error message
  - **DOC-01:** `proof` vs `ext` documentation gap
  - **HYP-01:** the tip height may be cached

---

## 11. Time spent

| Activity | Time |
|---|---|
| Setup and API discovery | _TODO: fill in_ |
| Manual exploration and evidence | _TODO: fill in_ |
| Framework and automated coverage | _TODO: fill in_ |
| README and clean-clone verification | _TODO: fill in_ |
| **Total** | _TODO: fill in_ |

---

## 12. Known limitations

- **Depends on the live service.** Tests need the public service to be up; when it is down, they report service failures. This is by design, because no mocks are used.
- **Only one fixture.** One block and one confidential transaction are covered. Other Liquid cases (peg-ins, asset issuance, coinbase, fully visible transactions) are not.
- **Targeted field checks, not a full schema.** Response checks cover selected fields and types; there is no complete JSON-schema validation.
- **Error text may change.** The error bodies are undocumented, so the exact-text assertions may need updating if the API's wording changes.
- **Per-run cache.** The cache lives in memory, separately in each worker, and only for one run.
- **Limited verification.** The suite was verified on macOS only. The CI workflow has not run yet, because it runs once the repository is pushed to GitHub.

## 13. Next steps

- Add JSON-schema validation of whole responses, for example with `ajv` or `zod`.
- Add more Liquid fixtures: a peg-in, an asset issuance, and a fully visible transaction.
- Tag tests (`@smoke`, `@negative`) for selective runs.
- Add a scheduled daily CI run to catch API changes early.

## 14. Reused code and AI assistance

- **Reused code:** none. Only standard packages are used: `@playwright/test`, `typescript`, `dotenv` and `@types/node`.
- **AI assistance:** Claude Code (Anthropic) helped plan the work, write the framework code, run the manual requests, and draft the documentation.
- **How the generated output was checked:**
  - `npm run typecheck` and the full suite pass against the live API, including from a clean copy with `npm ci`.
  - A single test was run alone to confirm tests do not depend on each other.
  - Failure handling was checked on purpose:
    - an unreachable host is reported as **service failures**
    - the Bitcoin API as the base URL (wrong data) is reported as an **assertion failure**
    - a local stand-in server returning `503` then `200` was retried and passed
    - the same server returning `429` stopped after one request
  - Every excerpt in the manual-testing notes was compared with the saved evidence files.
  - All code was read and reviewed before it was submitted.
