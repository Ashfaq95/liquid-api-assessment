import type { APIRequestContext } from '@playwright/test';
import { type ApiResponse, httpGet } from '../../core/http-client';
import type { TransactionStatusApiResponse } from './transaction-status.type';

export default class TransactionStatusClient {
  constructor(private readonly request: APIRequestContext) {}

  getTransactionStatusApiResponse(txid: string): Promise<ApiResponse<TransactionStatusApiResponse>> {
    return httpGet(this.request, `/tx/${encodeURIComponent(txid)}/status`);
  }
}
