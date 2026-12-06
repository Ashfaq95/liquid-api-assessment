import type { APIRequestContext } from '@playwright/test';
import BaseService from '../../core/base.service';
import type { TransactionStatusApiResponse } from '../transaction-status/transaction-status.type';
import TransactionClient from './transaction.client';
import type {
  ConfidentialOutput,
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

  async init(txid: string): Promise<void> {
    this.setResponse(await this.client.getTransactionApiResponse(txid));
  }

  getTransaction(): TransactionApiResponse {
    return this.getBody();
  }

  getTxid(): string {
    return this.getTransaction().txid;
  }

  getInputs(): TransactionInput[] {
    return this.getTransaction().vin;
  }

  getOutputs(): TransactionOutput[] {
    return this.getTransaction().vout;
  }

  getFee(): number {
    return this.getTransaction().fee;
  }

  /** The status embedded in the transaction (same shape as GET /tx/:txid/status). */
  getEmbeddedStatus(): TransactionStatusApiResponse {
    return this.getTransaction().status;
  }

  /** Outputs that show a readable amount and asset. */
  getVisibleOutputs(): VisibleOutput[] {
    return this.getOutputs().filter(
      (output): output is VisibleOutput => output.value !== undefined && output.asset !== undefined,
    );
  }

  /** Outputs whose amount and asset are hidden behind commitments. */
  getConfidentialOutputs(): ConfidentialOutput[] {
    return this.getOutputs().filter(
      (output): output is ConfidentialOutput =>
        output.valuecommitment !== undefined && output.assetcommitment !== undefined,
    );
  }

  /** Outputs that are neither visible nor confidential (should be none). */
  getUnrecognisedOutputs(): TransactionOutput[] {
    const known = new Set<TransactionOutput>([...this.getVisibleOutputs(), ...this.getConfidentialOutputs()]);
    return this.getOutputs().filter((output) => !known.has(output));
  }

  /**
   * The readable amount of one output, or undefined when the amount is hidden.
   * A hidden amount is never turned into 0.
   */
  getOutputValue(index: number): number | undefined {
    return this.getOutputs()[index]?.value;
  }

  /** Liquid fees are explicit outputs with scriptpubkey_type "fee". */
  getFeeOutput(): TransactionOutput | undefined {
    return this.getOutputs().find((output) => output.scriptpubkey_type === 'fee');
  }
}
