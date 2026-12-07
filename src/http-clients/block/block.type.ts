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
  ext?: unknown;
  proof?: unknown;
}
