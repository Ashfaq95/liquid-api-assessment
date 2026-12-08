import type { APIRequestContext } from '@playwright/test';
import BaseService from '../../core/base.service';
import TransactionStatusClient from './transaction-status.client';
import type { TransactionStatusApiResponse } from './transaction-status.type';

export default class TransactionStatusService extends BaseService<TransactionStatusApiResponse> {
  private readonly client: TransactionStatusClient;

  constructor(request: APIRequestContext) {
    super();
    this.client = new TransactionStatusClient(request);
  }

  async init(txid: string): Promise<this> {
    this.setResponse(await this.client.getTransactionStatusApiResponse(txid));
    return this;
  }

  isConfirmed(): boolean {
    return this.getBody().confirmed;
  }

  getBlockHeight(): number | undefined {
    return this.getBody().block_height;
  }

  getBlockHash(): string | undefined {
    return this.getBody().block_hash;
  }
}
