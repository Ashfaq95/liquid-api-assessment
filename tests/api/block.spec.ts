import { expect, test } from '@playwright/test';
import BlockHeightService from '../../src/http-clients/block-height/block-height.service';
import BlockTxidsService from '../../src/http-clients/block-txids/block-txids.service';
import BlockService from '../../src/http-clients/block/block.service';
import { formats, historicalBlock } from '../../src/config/test-data';

test.describe('Blocks', () => {
  test('should return the block hash for a block height', async ({ request }) => {
    const blockHeightService = new BlockHeightService(request);
    await blockHeightService.init(historicalBlock.height);

    expect(blockHeightService.getStatusCode(), blockHeightService.getResponseSummary()).toBe(200);
    expect(blockHeightService.getContentType()).toContain('text/plain');
    expect(blockHeightService.getBlockHash()).toMatch(formats.hex64);
    expect(blockHeightService.getBlockHash()).toBe(historicalBlock.hash);
  });

  test('should return the block details for a block hash', async ({ request }) => {
    const blockService = new BlockService(request);
    await blockService.init(historicalBlock.hash);

    expect(blockService.getStatusCode(), blockService.getResponseSummary()).toBe(200);
    expect(blockService.getId()).toBe(historicalBlock.hash);
    expect(blockService.getHeight()).toBe(historicalBlock.height);
    expect(blockService.getTxCount()).toBe(historicalBlock.txCount);
    expect(Number.isInteger(blockService.getTimestamp()), 'timestamp should be a whole number').toBe(true);
    expect(Number.isInteger(blockService.getSize()), 'size should be a whole number').toBe(true);
    expect(Number.isInteger(blockService.getWeight()), 'weight should be a whole number').toBe(true);
  });

  test('should return the unique transaction IDs of a block, matching its transaction count', async ({ request }) => {
    const blockService = new BlockService(request);
    await blockService.init(historicalBlock.hash);
    expect(blockService.getStatusCode(), blockService.getResponseSummary()).toBe(200);

    const blockTxidsService = new BlockTxidsService(request);
    await blockTxidsService.init(historicalBlock.hash);

    expect(blockTxidsService.getStatusCode(), blockTxidsService.getResponseSummary()).toBe(200);
    expect(Array.isArray(blockTxidsService.getTxids()), 'response should be a list').toBe(true);
    for (const txid of blockTxidsService.getTxids()) {
      expect(txid).toMatch(formats.hex64);
    }
    expect(blockTxidsService.getUniqueTxidCount(), 'txids should be unique').toBe(blockTxidsService.getTxidCount());
    expect(blockTxidsService.getTxidCount()).toBe(blockService.getTxCount());
  });
});
