import { expect, test } from '@playwright/test';
import BlockTxidsService from '../../src/http-clients/block-txids/block-txids.service';
import TransactionStatusService from '../../src/http-clients/transaction-status/transaction-status.service';
import TransactionService from '../../src/http-clients/transaction/transaction.service';
import { confidentialTransaction, formats, historicalBlock } from '../../src/test-data';

test.describe('Confidential transaction', () => {
  test('Transaction lookup: txid matches and the transaction is in the historical block', async ({ request }) => {
    const transactionService = new TransactionService(request);
    await transactionService.init(confidentialTransaction.txid);
    expect(transactionService.getStatusCode(), transactionService.describe()).toBe(200);
    expect(transactionService.getTxid()).toBe(confidentialTransaction.txid);

    // Related data: the transaction must be listed in its block.
    const blockTxidsService = new BlockTxidsService(request);
    await blockTxidsService.init(historicalBlock.hash);
    expect(blockTxidsService.getStatusCode(), blockTxidsService.describe()).toBe(200);
    expect(blockTxidsService.containsTxid(transactionService.getTxid()), 'transaction should be in its block').toBe(true);

    expect(Array.isArray(transactionService.getInputs()), 'vin should be an array').toBe(true);
    expect(Array.isArray(transactionService.getOutputs()), 'vout should be an array').toBe(true);
    expect(transactionService.getInputs().length).toBeGreaterThan(0);
    expect(transactionService.getOutputs().length).toBeGreaterThan(0);

    const transaction = transactionService.getTransaction();
    for (const field of ['version', 'locktime', 'size', 'weight', 'fee'] as const) {
      expect(Number.isInteger(transaction[field]), `${field} should be a whole number`).toBe(true);
    }
    for (const input of transactionService.getInputs()) {
      expect(input.txid).toMatch(formats.hex64);
      expect(typeof input.is_coinbase).toBe('boolean');
    }
    expect(transactionService.getEmbeddedStatus().block_hash).toBe(historicalBlock.hash);
  });

  test('Liquid outputs: visible outputs show value and asset, hidden outputs show only commitments', async ({
    request,
  }) => {
    const transactionService = new TransactionService(request);
    await transactionService.init(confidentialTransaction.txid);
    expect(transactionService.getStatusCode(), transactionService.describe()).toBe(200);

    const visibleOutputs = transactionService.getVisibleOutputs();
    const confidentialOutputs = transactionService.getConfidentialOutputs();

    expect(visibleOutputs.length, 'at least one output should be visible').toBeGreaterThan(0);
    expect(confidentialOutputs.length, 'at least one output should be confidential').toBeGreaterThan(0);
    expect(transactionService.getUnrecognisedOutputs(), 'every output should be visible or confidential').toEqual([]);

    for (const output of visibleOutputs) {
      expect(Number.isInteger(output.value) && output.value >= 0, 'value should be a whole number').toBe(true);
      expect(output.asset).toMatch(formats.hex64);
    }

    for (const output of confidentialOutputs) {
      expect(output.valuecommitment).toMatch(formats.valueCommitment);
      expect(output.assetcommitment).toMatch(formats.assetCommitment);
      // A hidden amount must stay hidden: no value field at all, and never 0.
      expect(output, 'confidential output must not expose a value').not.toHaveProperty('value');
      expect(output, 'confidential output must not expose an asset').not.toHaveProperty('asset');
      const index = transactionService.getOutputs().indexOf(output);
      expect(transactionService.getOutputValue(index), `vout ${index}: hidden amount must not be 0`).toBeUndefined();
    }

    // Liquid fees are always explicit: the fee output's value must equal the transaction fee.
    expect(transactionService.getFeeOutput(), 'transaction should have a fee output').toBeDefined();
    expect(transactionService.getFeeOutput()?.value).toBe(transactionService.getFee());
  });

  test('Confirmation: transaction is confirmed in block 3000009', async ({ request }) => {
    const transactionStatusService = new TransactionStatusService(request);
    await transactionStatusService.init(confidentialTransaction.txid);

    expect(transactionStatusService.getStatusCode(), transactionStatusService.describe()).toBe(200);
    expect(transactionStatusService.isConfirmed()).toBe(true);
    expect(transactionStatusService.getBlockHeight()).toBe(historicalBlock.height);
    expect(transactionStatusService.getBlockHash()).toBe(historicalBlock.hash);
  });
});
