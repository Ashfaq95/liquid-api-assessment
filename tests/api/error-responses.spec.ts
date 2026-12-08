import { expect, test } from '@playwright/test';
import type BaseService from '../../src/core/base.service';
import AssetService from '../../src/http-clients/asset/asset.service';
import BlockHeightService from '../../src/http-clients/block-height/block-height.service';
import BlockService from '../../src/http-clients/block/block.service';
import TransactionService from '../../src/http-clients/transaction/transaction.service';
import { errorMessages, formats, malformedInputs, missingTxid, unknownAssetId } from '../../src/config/test-data';

test.describe('Error responses', () => {
  test('should return 400 for a badly formatted block hash, transaction ID and block height', async ({ request }) => {
    await test.step(`block hash "${malformedInputs.blockHash}" returns 400`, async () => {
      const blockService = new BlockService(request);
      await blockService.init(malformedInputs.blockHash);
      expectBadRequest(blockService, errorMessages.invalidHex);
    });

    await test.step(`txid "${malformedInputs.txid}" returns 400`, async () => {
      const transactionService = new TransactionService(request);
      await transactionService.init(malformedInputs.txid);
      expectBadRequest(transactionService, errorMessages.invalidHex);
    });

    await test.step(`block height "${malformedInputs.blockHeight}" returns 400`, async () => {
      const blockHeightService = new BlockHeightService(request);
      await blockHeightService.init(malformedInputs.blockHeight);
      expectBadRequest(blockHeightService, errorMessages.invalidNumber);
    });
  });

  test('should return 404 for a transaction ID that does not exist', async ({ request }) => {
    expect(missingTxid, 'the txid must be correctly formatted').toMatch(formats.hex64);

    const transactionService = new TransactionService(request);
    await transactionService.init(missingTxid);

    expect(transactionService.getStatusCode(), transactionService.getResponseSummary()).toBe(404);
    expect(transactionService.getBodyText()).toBe(errorMessages.transactionNotFound);
  });

  test('should return 404 for an unknown asset ID', async ({ request }) => {
    const assetService = new AssetService(request);
    await assetService.init(unknownAssetId);

    expect(assetService.getStatusCode(), assetService.getResponseSummary()).toBe(404);
    expect(assetService.getBodyText()).toBe(errorMessages.assetNotFound);
  });
});

function expectBadRequest(service: BaseService<unknown>, expectedMessage: string): void {
  expect.soft(service.getStatusCode(), service.getResponseSummary()).toBe(400);
  expect.soft(service.getBodyText()).toBe(expectedMessage);
}
