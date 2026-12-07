import type { APIRequestContext } from '@playwright/test';
import { type ApiResponse, httpGet } from '../../core/http-client';
import type { TipHeightApiResponse } from './tip-height.type';

export default class TipHeightClient {
  constructor(private readonly request: APIRequestContext) {}

  getTipHeightApiResponse(): Promise<ApiResponse<TipHeightApiResponse>> {
    return httpGet(this.request, '/blocks/tip/height');
  }
}
