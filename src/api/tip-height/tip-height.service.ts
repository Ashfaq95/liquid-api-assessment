import type { APIRequestContext } from '@playwright/test';
import BaseService from '../../core/base.service';
import TipHeightClient from './tip-height.client';
import type { TipHeightApiResponse } from './tip-height.type';

export default class TipHeightService extends BaseService<TipHeightApiResponse> {
  private readonly client: TipHeightClient;

  constructor(request: APIRequestContext) {
    super();
    this.client = new TipHeightClient(request);
  }

  async init(): Promise<void> {
    this.setResponse(await this.client.getTipHeightApiResponse());
  }

  /** The height exactly as returned (plain text), for format checks. */
  getTipHeightText(): string {
    return this.getBodyText();
  }

  getTipHeight(): number {
    return Number(this.getTipHeightText());
  }
}
