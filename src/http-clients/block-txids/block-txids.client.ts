import type { APIRequestContext } from '@playwright/test';
import { type ApiResponse, httpGetCached } from '../../core/http-client';
import type { BlockTxidsApiResponse } from './block-txids.type';

export default class BlockTxidsClient {
  constructor(private readonly request: APIRequestContext) {}

  getBlockTxidsApiResponse(hash: string): Promise<ApiResponse<BlockTxidsApiResponse>> {
    return httpGetCached(this.request, `/block/${encodeURIComponent(hash)}/txids`);
  }
}
