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
  ext?: BlockExtension;
}

export type BlockExtension = LegacyBlockExtension | DynafedBlockExtension;

export interface LegacyBlockExtension {
  challenge: string;
  solution: string;
}

export interface DynafedBlockExtension {
  current: DynafedParams;
  proposed: Partial<DynafedParams>;
  signblock_witness: number[][];
}

export interface DynafedParams {
  signblockscript: string;
  signblock_witness_limit: number;
  elided_root: string;
}
