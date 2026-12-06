import type { APIRequestContext } from '@playwright/test';
import { type ApiResponse, httpGetCached } from '../../core/http-client';
import type { TransactionApiResponse } from './transaction.type';

export default class TransactionClient {
  constructor(private readonly request: APIRequestContext) {}

  /** GET /tx/:txid. A transaction's content never changes once it exists, so the response is cached. */
  getTransactionApiResponse(txid: string): Promise<ApiResponse<TransactionApiResponse>> {
    return httpGetCached(this.request, `/tx/${encodeURIComponent(txid)}`);
  }
}
