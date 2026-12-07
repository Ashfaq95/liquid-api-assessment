# Manual Testing Notes – Liquid API

| Item | Value |
|---|---|
| Date and time | 6 Dec 2026, 22:00:33 – 22:00:45 (UTC+06:00) |
| Base URL | `https://blockstream.info/liquid/api` |
| Tool | Postman (evidence files captured with curl 8.7.1) |
| Evidence | Full response (headers and body) for every request in [`evidence/`](evidence/) |

**Test data:**
- `{hash}` = `641d48c6cb93500d1773a8ceb9bdf6766aa921a43b30e77cacd01bf3cde97e78` (block 3000009)
- `{txid}` = `5ce71ca4d9d674cd27e33fda434914fc84f8390ae79c578989b3e6b95f7c94b7` (a confidential transaction in that block)

---

## 1. Charters

**Charter 1: Do related lookups agree, and are hidden values shown safely?**

| | |
|---|---|
| Question / risk | Block, transaction-list and transaction data come from different endpoints and could disagree. A hidden (confidential) amount could be shown as `0`. |
| Endpoints and inputs | `/block-height/3000009`, `/block/{hash}`, `/block/{hash}/txids`, `/tx/{txid}`, `/tx/{txid}/status`, `/blocks/tip/height` |
| Evidence needed | Matching hash, height and txid across responses; `tx_count` = number of txids; for each output, whether it shows `value`/`asset` or only commitments |

**Charter 2: How does the API reject bad input compared with missing data?**

| | |
|---|---|
| Question / risk | Clients must be able to tell "badly formatted ID" apart from "ID does not exist". Bad input must not cause a 5xx. |
| Endpoints and inputs | `/block/not-a-valid-hash`, `/tx/not-a-valid-txid`, `/block-height/abc`, `/tx/{missing txid}`, plus follow-ups chosen from the results |
| Evidence needed | Status code and error body for each request |

---

## 2. Requests

All requests use the `GET` method.

### Charter 1

| # | Endpoint | Input | Expected | Actual | Response excerpt |
|---|---|---|---|---|---|
| R01 | `/block-height/{height}` | height 3000009 | 200, plain-text `{hash}` | 200 | `641d48c6…e97e78` ([R01](evidence/R01-block-hash-by-height.txt)) |
| R02 | `/block/{hash}` | block hash | 200, height 3000009, tx_count 3 | 200 | `"height":3000009`, `"tx_count":3`; has `ext`, no `proof` ([R02](evidence/R02-block-details.txt)) |
| R03 | `/block/{hash}/txids` | block hash | 200, 3 unique IDs including `{txid}` | 200 | 3 unique IDs; `{txid}` is the 2nd ([R03](evidence/R03-block-txids.txt)) |
| R04 | `/tx/{txid}` | txid | 200, some outputs hidden | 200 | vout 0 and 1: only `valuecommitment` and `assetcommitment`. vout 2 (`fee`): `"value":249`, `"asset":"6f0279e9…"`. `"fee":249` ([R04](evidence/R04-confidential-tx.txt)) |
| R05 | `/tx/{txid}/status` | txid | 200, confirmed in block 3000009 | 200 | `"confirmed":true`, `"block_height":3000009` ([R05](evidence/R05-tx-status.txt)) |
| R06 | `/blocks/tip/height` | none | 200, a positive whole number | 200 | `4176721`; `cache-control: max-age=10` ([R06](evidence/R06-tip-height.txt)) |

### Charter 2

API.md does not document these errors. The expectations therefore follow common REST practice: **bad format → 400**, and **well-formed but missing → 404**.

| # | Endpoint | Input | Expected | Actual | Response body |
|---|---|---|---|---|---|
| R07 | `/block/{hash}` | `not-a-valid-hash` | 400 | 400 | `Invalid hex string` ([R07](evidence/R07-malformed-block-hash.txt)) |
| R08 | `/tx/{txid}` | `not-a-valid-txid` | 400 | 400 | `Invalid hex string` ([R08](evidence/R08-malformed-txid.txt)) |
| R09 | `/block-height/{height}` | `abc` | 400 | 400 | `Invalid number` ([R09](evidence/R09-malformed-height.txt)) |
| R10 | `/tx/{txid}` | missing txid (64 hex) | 404 | 404 | `Transaction not found` ([R10](evidence/R10-missing-tx.txt)) |
| R11 | `/tx/{txid}` *(follow-up)* | valid hex, 62 characters | 400, length error | 400 | `Invalid hex string` ([R11](evidence/R11-valid-hex-wrong-length.txt)) |
| R12 | `/block-height/{height}` *(follow-up)* | `99999999` | 404 | 404 | `Block not found` ([R12](evidence/R12-future-height.txt)) |
| R13 | `/block-height/{height}` *(follow-up)* | `-1` | 400 | 400 | `Invalid number` ([R13](evidence/R13-negative-height.txt)) |
| R14 | `/block/{hash}` *(follow-up)* | hash in uppercase | 200 or 400 | 200 | Same block, `id` returned in lowercase ([R14](evidence/R14-uppercase-block-hash.txt)) |

**The missing txid (R10):**
- **How it was chosen:** the real `{txid}` with its last character changed (`7` → `8`). It has a valid format but does not exist on Liquid mainnet.
- **How it differs from a malformed ID:** a malformed ID cannot be parsed, so it gets 400. A missing ID is parsed and looked up, and gets 404.

---

## 3. Observations and follow-up decisions

| Observation | What I tested next | Result |
|---|---|---|
| R08 said "Invalid hex string". Does the API check the characters or the length? | R11: valid hex with the wrong length | Same message, so it is misleading (DEF-01) |
| R09 gave 400 for `abc`. What about a valid number that does not exist? | R12: a future height; R13: a negative height | Future height → 404, negative height → 400 |
| All hashes are returned in lowercase. Is lookup case-sensitive? | R14: the hash in uppercase | Accepted (200) |
| R02 has `ext` and no `proof` field, but API.md says Elements blocks have `proof` | Decided the automated tests must not require `proof` | DOC-01 |
| R06 is cached (`max-age=10`) | Not polled, to avoid extra load | HYP-01 |

---

## 4. Conclusions

- **Charter 1:** all lookups agree: height → hash → 3 txids → transaction → status, all pointing to the same block. Hidden outputs show only commitments and never a `value`, so a hidden amount is not shown as `0`. Only the fee output shows a readable amount (249).
- **Charter 2:** the API is consistent: bad format → 400, well-formed but missing → 404. Error bodies are short plain text. No bad input caused a 5xx.

## 5. Gaps and untested risks

- **Narrow sample:** only one block and one confidential transaction. Peg-ins, asset issuance and coinbase transactions were not checked.
- **Rate limits and outages not seen:** no 429 or 5xx responses appeared, so their format is unknown.
- **Error text may change:** error bodies are undocumented, so their wording could change without notice.
- **Commitments checked for format only:** no cryptographic checks (out of scope).

---

## 6. Findings

### DEF-01: Misleading error for valid hex of the wrong length *(confirmed defect, low)*
- **Request:**
  ```bash
  curl -i "https://blockstream.info/liquid/api/tx/5ce71ca4d9d674cd27e33fda434914fc84f8390ae79c578989b3e6b95f7c94"
  ```
  This is 62 hex characters.
- **Expected:** 400, with a message about the length.
- **Actual:** 400, `Invalid hex string`. The input is valid hex.
- **Supporting response:** [R11](evidence/R11-valid-hex-wrong-length.txt)
- **Impact:** a developer with a truncated ID checks the wrong thing. No wrong data is returned.

### DOC-01: API.md says blocks have `proof`, but the API returns `ext` *(documentation gap)*
- **Request:**
  ```bash
  curl -i "https://blockstream.info/liquid/api/block/641d48c6cb93500d1773a8ceb9bdf6766aa921a43b30e77cacd01bf3cde97e78"
  ```
- **Expected (API.md):** "Elements-based chains have an additional `proof` field."
- **Actual:** no `proof` field; there is an `ext` object instead.
- **Supporting response:** [R02](evidence/R02-block-details.txt)
- **Impact:** a client built from the docs expects `proof` and fails.

### HYP-01: The latest block height may be up to 10 seconds old *(hypothesis)*
- **Request:**
  ```bash
  curl -i "https://blockstream.info/liquid/api/blocks/tip/height"
  ```
- **Expected:** the current tip height.
- **Actual:** `4176721`, with `cache-control: public, max-age=10` and `X-Cache-Status: HIT`.
- **Supporting response:** [R06](evidence/R06-tip-height.txt)
- **Impact:** clients may see an old height for a few seconds after a new block. Not confirmed, because that would need repeated polling.

---

## 7. Public service behaviour

- **Volume:** 14 low-volume requests, sent one at a time.
- **Service health:** no 429 or 5xx responses.
- **Live results:** every result above is a live API response; nothing is mocked.
