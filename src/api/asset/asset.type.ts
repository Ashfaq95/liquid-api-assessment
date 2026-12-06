// ─── GET /asset/:asset_id ─────────────────────────────────────────────────────

/**
 * Asset details (Liquid only). The native asset (L-BTC) returns `asset_id`, `chain_stats`
 * and `mempool_stats`. Issued assets also return issuance details (selected fields below).
 */
export interface AssetApiResponse {
  asset_id: string;
  chain_stats: Record<string, number>;
  mempool_stats: Record<string, number>;
  // Issued assets only
  issuance_txin?: { txid: string; vin: number };
  contract_hash?: string;
  name?: string;
  ticker?: string;
  precision?: number;
}
