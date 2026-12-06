import type { APIRequestContext } from '@playwright/test';
import { type ApiResponse, httpGet } from '../../core/http-client';
import type { BlockHeightApiResponse } from './block-height.type';

export default class BlockHeightClient {
  constructor(private readonly request: APIRequestContext) {}

  /** GET /block-height/:height. Not cached: the block at a recent height can still change. */
  getBlockHeightApiResponse(height: number | string): Promise<ApiResponse<BlockHeightApiResponse>> {
    return httpGet(this.request, `/block-height/${encodeURIComponent(height)}`);
  }
}
