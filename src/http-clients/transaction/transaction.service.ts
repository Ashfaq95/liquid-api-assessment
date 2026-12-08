import type { APIRequestContext } from '@playwright/test';
import BaseService from '../../core/base.service';
import TransactionClient from './transaction.client';
import type {
  HiddenOutput,
  TransactionApiResponse,
  TransactionInput,
  TransactionOutput,
  VisibleOutput,
} from './transaction.type';

export default class TransactionService extends BaseService<TransactionApiResponse> {
  private readonly client: TransactionClient;

  constructor(request: APIRequestContext) {
    super();
    this.client = new TransactionClient(request);
  }

  async init(txid: string): Promise<this> {
    this.setResponse(await this.client.getTransactionApiResponse(txid));
    return this;
  }

  getTransaction(): TransactionApiResponse {
    return this.getBody();
  }

  getTxid(): string {
    return this.getBody().txid;
  }

  getInputs(): TransactionInput[] {
    return this.getBody().vin;
  }

  getOutputs(): TransactionOutput[] {
    return this.getBody().vout;
  }

  getVisibleOutputs(): VisibleOutput[] {
    return this.getOutputs().filter(
      (output): output is VisibleOutput => output.value !== undefined && output.asset !== undefined,
    );
  }

  getHiddenOutputs(): HiddenOutput[] {
    return this.getOutputs().filter(
      (output): output is HiddenOutput => output.valuecommitment !== undefined && output.assetcommitment !== undefined,
    );
  }

  getOutputValue(index: number): number | undefined {
    return this.getOutputs()[index]?.value;
  }
}
