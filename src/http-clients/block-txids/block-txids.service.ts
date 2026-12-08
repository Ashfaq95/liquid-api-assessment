import type { APIRequestContext } from '@playwright/test';
import BaseService from '../../core/base.service';
import BlockTxidsClient from './block-txids.client';
import type { BlockTxidsApiResponse } from './block-txids.type';

export default class BlockTxidsService extends BaseService<BlockTxidsApiResponse> {
  private readonly client: BlockTxidsClient;

  constructor(request: APIRequestContext) {
    super();
    this.client = new BlockTxidsClient(request);
  }

  async init(hash: string): Promise<this> {
    this.setResponse(await this.client.getBlockTxidsApiResponse(hash));
    return this;
  }

  getTxids(): BlockTxidsApiResponse {
    return this.getBody();
  }

  getTxidCount(): number {
    return this.getTxids().length;
  }

  getUniqueTxidCount(): number {
    return new Set(this.getTxids()).size;
  }

  hasTxid(txid: string): boolean {
    return this.getTxids().includes(txid);
  }
}
