import { readNonNegativeInteger, readText } from './config';

/** Block height, block hash and txid come from the .env file (TEST_BLOCK_HEIGHT, TEST_BLOCK_HASH, TEST_TXID). */
export const historicalBlock = {
  height: readNonNegativeInteger('TEST_BLOCK_HEIGHT'),
  hash: readText('TEST_BLOCK_HASH'),
  txCount: 3,
} as const;

export const confidentialTransaction = {
  txid: readText('TEST_TXID'),
} as const;

export const missingTxid = `${confidentialTransaction.txid.slice(0, -1)}8`;

export const unknownAssetId = '1'.repeat(64);

export const malformedInputs = {
  blockHash: 'not-a-valid-hash',
  txid: 'not-a-valid-txid',
  blockHeight: 'abc',
} as const;

export const errorMessages = {
  invalidHex: 'Invalid hex string',
  invalidNumber: 'Invalid number',
  transactionNotFound: 'Transaction not found',
  assetNotFound: 'Asset id not found',
} as const;

export const formats = {
  hex64: /^[0-9a-f]{64}$/,
  valueCommitment: /^0[89][0-9a-f]{64}$/,
  assetCommitment: /^0[ab][0-9a-f]{64}$/,
  positiveWholeNumber: /^[1-9][0-9]*$/,
} as const;
