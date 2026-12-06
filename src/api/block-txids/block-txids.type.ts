// ─── GET /block/:hash/txids ───────────────────────────────────────────────────

/** JSON list of the transaction IDs in the block (each 64 hex characters). */
export type BlockTxidsApiResponse = string[];
