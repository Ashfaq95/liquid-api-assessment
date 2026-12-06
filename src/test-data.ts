/**
 * Test data and expected formats. All Liquid mainnet values were verified against the live
 * API on 6 Dec 2026 (see docs/manual-testing.md). Only historical, confirmed data is used, so
 * results are repeatable. The chain tip changes every block, so it is never stored here.
 */

/** Historical block supplied in the assessment brief. */
export const historicalBlock = {
  height: 3000009,
  hash: '641d48c6cb93500d1773a8ceb9bdf6766aa921a43b30e77cacd01bf3cde97e78',
  txCount: 3,
} as const;

/** Confidential transaction inside `historicalBlock`. */
export const confidentialTransaction = {
  txid: '5ce71ca4d9d674cd27e33fda434914fc84f8390ae79c578989b3e6b95f7c94b7',
} as const;

/**
 * A correctly formatted (64 hex characters) txid that does not exist on Liquid mainnet.
 * Built from the real txid with only its last character changed (7 -> 8), so it passes every
 * format check but the chance of matching a real transaction is effectively zero.
 * All zeros was avoided because the null hash has a special meaning in Bitcoin-style chains.
 */
export const missingTxid = `${confidentialTransaction.txid.slice(0, -1)}8`;

/**
 * A correctly formatted asset ID that is not a known asset. API.md documents that
 * "An unknown local asset returns HTTP 404" for GET /asset/:asset_id.
 */
export const unknownAssetId = '1'.repeat(64);

/** Incorrectly formatted inputs named in the brief. */
export const malformedInputs = {
  blockHash: 'not-a-valid-hash',
  txid: 'not-a-valid-txid',
  blockHeight: 'abc',
} as const;

/**
 * Plain-text error bodies recorded during manual testing (docs/manual-testing.md).
 * Only "unknown asset -> 404" is documented in API.md; the rest are observed behaviour.
 */
export const errorMessages = {
  invalidHex: 'Invalid hex string',
  invalidNumber: 'Invalid number',
  transactionNotFound: 'Transaction not found',
  assetNotFound: 'Asset id not found',
} as const;

/** Expected formats used by the assertions. */
export const formats = {
  /** Block hashes, txids and asset IDs: 64 lowercase hex characters. */
  hex64: /^[0-9a-f]{64}$/,
  /** Confidential value commitment: 33 bytes, prefix 08 or 09. */
  valueCommitment: /^0[89][0-9a-f]{64}$/,
  /** Confidential asset commitment: 33 bytes, prefix 0a or 0b. */
  assetCommitment: /^0[ab][0-9a-f]{64}$/,
  /** Plain-text positive whole number: no sign, spaces or leading zeros. */
  positiveWholeNumber: /^[1-9][0-9]*$/,
} as const;
