export const historicalBlock = {
  height: 3000009,
  hash: '641d48c6cb93500d1773a8ceb9bdf6766aa921a43b30e77cacd01bf3cde97e78',
  txCount: 3,
} as const;

export const confidentialTransaction = {
  txid: '5ce71ca4d9d674cd27e33fda434914fc84f8390ae79c578989b3e6b95f7c94b7',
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
