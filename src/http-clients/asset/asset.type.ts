export interface AssetApiResponse {
  asset_id: string;
  chain_stats: Record<string, number>;
  mempool_stats: Record<string, number>;
}
