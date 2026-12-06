// ─── GET /block/:hash ─────────────────────────────────────────────────────────

export interface BlockApiResponse {
  id: string;
  height: number;
  version: number;
  timestamp: number;
  mediantime: number;
  tx_count: number;
  size: number;
  weight: number;
  merkle_root: string;
  previousblockhash: string;
  // Liquid block signing data. The format varies (`ext` on this block, `proof` in API.md),
  // so tests do not assert it.
  ext?: unknown;
  proof?: unknown;
}
