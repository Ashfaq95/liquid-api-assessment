import type { APIRequestContext } from '@playwright/test';
import { type ApiResponse, httpGetCached } from '../../core/http-client';
import type { BlockApiResponse } from './block.type';

export default class BlockClient {
  constructor(private readonly request: APIRequestContext) {}

  /** GET /block/:hash. A block found by its hash never changes, so the response is cached. */
  getBlockApiResponse(hash: string): Promise<ApiResponse<BlockApiResponse>> {
    return httpGetCached(this.request, `/block/${encodeURIComponent(hash)}`);
  }
}
