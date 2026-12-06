import type { APIRequestContext } from '@playwright/test';
import BaseService from '../../core/base.service';
import AssetClient from './asset.client';
import type { AssetApiResponse } from './asset.type';

export default class AssetService extends BaseService<AssetApiResponse> {
  private readonly client: AssetClient;

  constructor(request: APIRequestContext) {
    super();
    this.client = new AssetClient(request);
  }

  async init(assetId: string): Promise<void> {
    this.setResponse(await this.client.getAssetApiResponse(assetId));
  }

  getAsset(): AssetApiResponse {
    return this.getBody();
  }

  getAssetId(): string {
    return this.getAsset().asset_id;
  }
}
