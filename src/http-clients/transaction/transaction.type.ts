import type { TransactionStatusApiResponse } from '../transaction-status/transaction-status.type';

// ─── GET /tx/:txid ────────────────────────────────────────────────────────────

export interface TransactionApiResponse {
  txid: string;
  version: number;
  locktime: number;
  size: number;
  weight: number;
  fee: number;
  vin: TransactionInput[];
  vout: TransactionOutput[];
  status: TransactionStatusApiResponse;
}

// ─── Inputs and outputs ───────────────────────────────────────────────────────

export interface TransactionInput {
  txid: string;
  vout: number;
  prevout: TransactionOutput | null;
  is_coinbase: boolean;
  is_pegin?: boolean;
  sequence: number;
}

/**
 * A Liquid output shows EITHER a readable amount and asset (`value`, `asset`)
 * OR commitments that hide them (`valuecommitment`, `assetcommitment`).
 */
export interface TransactionOutput {
  scriptpubkey: string;
  scriptpubkey_asm: string;
  scriptpubkey_type: string;
  scriptpubkey_address?: string;
  value?: number;
  asset?: string;
  valuecommitment?: string;
  assetcommitment?: string;
}

/** An output with a readable amount and asset. */
export type VisibleOutput = TransactionOutput & { value: number; asset: string };

/** An output whose amount and asset are hidden. It has no `value`: a hidden amount is never 0. */
export type ConfidentialOutput = TransactionOutput & { valuecommitment: string; assetcommitment: string };
