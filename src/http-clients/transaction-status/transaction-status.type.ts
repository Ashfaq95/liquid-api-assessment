export interface TransactionStatusApiResponse {
  confirmed: boolean;
  block_height?: number;
  block_hash?: string;
  block_time?: number;
}
