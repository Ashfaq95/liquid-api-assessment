import type { APIRequestContext } from '@playwright/test';
import BaseService from '../../core/base.service';
import BlockClient from './block.client';
import type { BlockApiResponse } from './block.type';

export default class BlockService extends BaseService<BlockApiResponse> {
  private readonly client: BlockClient;

  constructor(request: APIRequestContext) {
    super();
    this.client = new BlockClient(request);
  }

  async init(hash: string): Promise<this> {
    this.setResponse(await this.client.getBlockApiResponse(hash));
    return this;
  }

  getId(): string {
    return this.getBody().id;
  }

  getHeight(): number {
    return this.getBody().height;
  }

  getTxCount(): number {
    return this.getBody().tx_count;
  }

  getTimestamp(): number {
    return this.getBody().timestamp;
  }

  getSize(): number {
    return this.getBody().size;
  }

  getWeight(): number {
    return this.getBody().weight;
  }
}
