import type { APIRequestContext } from '@playwright/test';
import { type ApiResponse, httpGetCached } from '../../core/http-client';
import type { BlockTxidsApiResponse } from './block-txids.type';

export default class BlockTxidsClient {
  constructor(private readonly request: APIRequestContext) {}

  /** GET /block/:hash/txids. Fixed for a given block hash, so the response is cached. */
  getBlockTxidsApiResponse(hash: string): Promise<ApiResponse<BlockTxidsApiResponse>> {
    return httpGetCached(this.request, `/block/${encodeURIComponent(hash)}/txids`);
  }
}
