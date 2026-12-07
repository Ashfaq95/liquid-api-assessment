import { expect, test } from '@playwright/test';
import BlockTxidsService from '../../src/http-clients/block-txids/block-txids.service';
import TransactionStatusService from '../../src/http-clients/transaction-status/transaction-status.service';
import TransactionService from '../../src/http-clients/transaction/transaction.service';
import { confidentialTransaction, formats, historicalBlock } from '../../src/test-data';

test.describe('Confidential transaction', () => {
  test('Transaction lookup: txid matches and the transaction is in the historical block', async ({ request }) => {
    const transactionService = new TransactionService(request);
    await transactionService.load(confidentialTransaction.txid);
    expect(transactionService.getStatusCode(), transactionService.getResponseSummary()).toBe(200);
    expect(transactionService.getTxid()).toBe(confidentialTransaction.txid);

    const blockTxidsService = new BlockTxidsService(request);
    await blockTxidsService.load(historicalBlock.hash);
    expect(blockTxidsService.getStatusCode(), blockTxidsService.getResponseSummary()).toBe(200);
    expect(blockTxidsService.hasTxid(transactionService.getTxid()), 'transaction should be in its block').toBe(true);

    expect(Array.isArray(transactionService.getInputs()), 'vin should be an array').toBe(true);
    expect(Array.isArray(transactionService.getOutputs()), 'vout should be an array').toBe(true);

    const transaction = transactionService.getTransaction();
    for (const field of ['version', 'locktime', 'size', 'weight', 'fee'] as const) {
      expect(Number.isInteger(transaction[field]), `${field} should be a whole number`).toBe(true);
    }
  });

  test('Liquid outputs: visible outputs show value and asset, hidden outputs show only commitments', async ({
    request,
  }) => {
    const transactionService = new TransactionService(request);
    await transactionService.load(confidentialTransaction.txid);
    expect(transactionService.getStatusCode(), transactionService.getResponseSummary()).toBe(200);

    const visibleOutputs = transactionService.getVisibleOutputs();
    const hiddenOutputs = transactionService.getHiddenOutputs();
    expect(visibleOutputs.length, 'at least one output should be visible').toBeGreaterThan(0);
    expect(hiddenOutputs.length, 'at least one output should be hidden').toBeGreaterThan(0);

    for (const output of visibleOutputs) {
      expect(Number.isInteger(output.value) && output.value >= 0, 'value should be a whole number').toBe(true);
      expect(output.asset).toMatch(formats.hex64);
    }

    for (const output of hiddenOutputs) {
      const index = transactionService.getOutputs().indexOf(output);
      expect(output.valuecommitment).toMatch(formats.valueCommitment);
      expect(output.assetcommitment).toMatch(formats.assetCommitment);
      expect(output, 'hidden output must not expose a value').not.toHaveProperty('value');
      expect(output, 'hidden output must not expose an asset').not.toHaveProperty('asset');
      expect(transactionService.getOutputValue(index), `vout ${index}: hidden amount must not be 0`).toBeUndefined();
    }
  });

  test('Confirmation: transaction is confirmed in block 3000009', async ({ request }) => {
    const transactionStatusService = new TransactionStatusService(request);
    await transactionStatusService.load(confidentialTransaction.txid);

    expect(transactionStatusService.getStatusCode(), transactionStatusService.getResponseSummary()).toBe(200);
    expect(transactionStatusService.isConfirmed()).toBe(true);
    expect(transactionStatusService.getBlockHeight()).toBe(historicalBlock.height);
    expect(transactionStatusService.getBlockHash()).toBe(historicalBlock.hash);
  });
});
