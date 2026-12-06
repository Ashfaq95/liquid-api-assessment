import type { APIRequestContext } from '@playwright/test';
import BaseService from '../../core/base.service';
import BlockHeightClient from './block-height.client';
import type { BlockHeightApiResponse } from './block-height.type';

export default class BlockHeightService extends BaseService<BlockHeightApiResponse> {
  private readonly client: BlockHeightClient;

  constructor(request: APIRequestContext) {
    super();
    this.client = new BlockHeightClient(request);
  }

  async init(height: number | string): Promise<void> {
    this.setResponse(await this.client.getBlockHeightApiResponse(height));
  }

  /** The block hash, returned by the API as plain text. */
  getBlockHash(): string {
    return this.getBodyText();
  }
}
