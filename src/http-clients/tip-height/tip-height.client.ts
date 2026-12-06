import type { APIRequestContext } from '@playwright/test';
import { type ApiResponse, httpGet } from '../../core/http-client';
import type { TipHeightApiResponse } from './tip-height.type';

export default class TipHeightClient {
  constructor(private readonly request: APIRequestContext) {}

  /** GET /blocks/tip/height. Changes with every new block, so it is never cached. */
  getTipHeightApiResponse(): Promise<ApiResponse<TipHeightApiResponse>> {
    return httpGet(this.request, '/blocks/tip/height');
  }
}
