import type { TransactionStatusApiResponse } from '../transaction-status/transaction-status.type';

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

export interface TransactionInput {
  txid: string;
  vout: number;
  prevout: TransactionOutput | null;
  is_coinbase: boolean;
  is_pegin?: boolean;
  sequence: number;
}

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

export type VisibleOutput = TransactionOutput & { value: number; asset: string };

export type HiddenOutput = TransactionOutput & { valuecommitment: string; assetcommitment: string };
