// ─── GET /tx/:txid/status ─────────────────────────────────────────────────────

/** Confirmation status. Block fields are present only when the transaction is confirmed. */
export interface TransactionStatusApiResponse {
  confirmed: boolean;
  block_height?: number;
  block_hash?: string;
  block_time?: number;
}
