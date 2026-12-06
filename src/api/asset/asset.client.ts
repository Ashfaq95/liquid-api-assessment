import type { APIRequestContext } from '@playwright/test';
import { type ApiResponse, httpGet } from '../../core/http-client';
import type { AssetApiResponse } from './asset.type';

export default class AssetClient {
  constructor(private readonly request: APIRequestContext) {}

  /** GET /asset/:asset_id. API.md: "An unknown local asset returns HTTP 404." */
  getAssetApiResponse(assetId: string): Promise<ApiResponse<AssetApiResponse>> {
    return httpGet(this.request, `/asset/${encodeURIComponent(assetId)}`);
  }
}
