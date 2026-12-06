import { expect, test } from '@playwright/test';
import AssetService from '../../src/http-clients/asset/asset.service';
import BlockHeightService from '../../src/http-clients/block-height/block-height.service';
import BlockService from '../../src/http-clients/block/block.service';
import TransactionService from '../../src/http-clients/transaction/transaction.service';
import type BaseService from '../../src/core/base.service';
import { errorMessages, formats, malformedInputs, missingTxid, unknownAssetId } from '../../src/test-data';

/**
 * Expected behaviour used in these assertions:
 *  - Badly formatted input  -> 400 (the server cannot parse it).
 *  - Well-formed but missing -> 404 (parsed and looked up, nothing found).
 * Only "unknown asset -> 404" is documented in API.md. The other codes and the plain-text
 * bodies were recorded during manual testing (docs/manual-testing.md), so the body text is
 * asserted as the currently observed behaviour.
 */
test.describe('Error responses', () => {
  test('Malformed inputs: badly formatted hash, txid and height are rejected with 400', async ({ request }) => {
    await test.step(`block hash "${malformedInputs.blockHash}" -> 400 "${errorMessages.invalidHex}"`, async () => {
      const blockService = new BlockService(request);
      await blockService.init(malformedInputs.blockHash);
      expectBadRequest(blockService, errorMessages.invalidHex);
    });

    await test.step(`txid "${malformedInputs.txid}" -> 400 "${errorMessages.invalidHex}"`, async () => {
      const transactionService = new TransactionService(request);
      await transactionService.init(malformedInputs.txid);
      expectBadRequest(transactionService, errorMessages.invalidHex);
    });

    await test.step(`block height "${malformedInputs.blockHeight}" -> 400 "${errorMessages.invalidNumber}"`, async () => {
      const blockHeightService = new BlockHeightService(request);
      await blockHeightService.init(malformedInputs.blockHeight);
      expectBadRequest(blockHeightService, errorMessages.invalidNumber);
    });
  });

  test('Missing resource: a well-formed txid that does not exist returns 404', async ({ request }) => {
    expect(missingTxid, 'the ID under test must be correctly formatted').toMatch(formats.hex64);

    const transactionService = new TransactionService(request);
    await transactionService.init(missingTxid);

    expect(transactionService.getStatusCode(), transactionService.describe()).toBe(404);
    expect(transactionService.getContentType()).toContain('text/plain');
    expect(transactionService.getBodyText()).toBe(errorMessages.transactionNotFound);
  });

  test('Documented error: an unknown asset ID returns 404, as stated in API.md', async ({ request }) => {
    expect(unknownAssetId, 'the ID under test must be correctly formatted').toMatch(formats.hex64);

    const assetService = new AssetService(request);
    await assetService.init(unknownAssetId);

    expect(assetService.getStatusCode(), assetService.describe()).toBe(404);
    expect(assetService.getBodyText()).toBe(errorMessages.assetNotFound);
  });
});

/** Soft assertions: every malformed input is checked and reported, even if an earlier one fails. */
function expectBadRequest(service: BaseService<unknown>, expectedBody: string): void {
  expect.soft(service.getStatusCode(), service.describe()).toBe(400);
  expect.soft(service.getContentType()).toContain('text/plain');
  expect.soft(service.getBodyText()).toBe(expectedBody);
}
