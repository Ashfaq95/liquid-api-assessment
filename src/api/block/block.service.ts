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

  async init(hash: string): Promise<void> {
    this.setResponse(await this.client.getBlockApiResponse(hash));
  }

  getBlock(): BlockApiResponse {
    return this.getBody();
  }

  getId(): string {
    return this.getBlock().id;
  }

  getHeight(): number {
    return this.getBlock().height;
  }

  getTxCount(): number {
    return this.getBlock().tx_count;
  }

  getPreviousBlockHash(): string {
    return this.getBlock().previousblockhash;
  }

  /** The numeric fields whose types the brief asks to validate. */
  getTimestampSizeAndWeight(): { timestamp: number; size: number; weight: number } {
    const { timestamp, size, weight } = this.getBlock();
    return { timestamp, size, weight };
  }
}
