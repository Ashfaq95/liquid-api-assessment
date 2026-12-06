import { expect, test } from '@playwright/test';
import BlockHeightService from '../../src/http-clients/block-height/block-height.service';
import BlockTxidsService from '../../src/http-clients/block-txids/block-txids.service';
import BlockService from '../../src/http-clients/block/block.service';
import { formats, historicalBlock } from '../../src/test-data';

test.describe('Blocks', () => {
  test('Block lookup: height 3000009 returns the expected block hash as plain text', async ({ request }) => {
    const blockHeightService = new BlockHeightService(request);
    await blockHeightService.init(historicalBlock.height);

    expect(blockHeightService.getStatusCode(), blockHeightService.describe()).toBe(200);
    expect(blockHeightService.getContentType()).toContain('text/plain');
    expect(blockHeightService.getBlockHash()).toMatch(formats.hex64);
    expect(blockHeightService.getBlockHash()).toBe(historicalBlock.hash);
  });

  test('Block details: id, height, tx_count and selected field types are correct', async ({ request }) => {
    const blockService = new BlockService(request);
    await blockService.init(historicalBlock.hash);

    expect(blockService.getStatusCode(), blockService.describe()).toBe(200);
    expect(blockService.getContentType()).toContain('application/json');
    expect(blockService.getId()).toBe(historicalBlock.hash);
    expect(blockService.getHeight()).toBe(historicalBlock.height);
    expect(blockService.getTxCount()).toBe(historicalBlock.txCount);

    // Selected types only. Bitcoin mining fields and the Liquid signing format (`ext` or `proof`)
    // are deliberately not asserted.
    for (const [field, value] of Object.entries(blockService.getTimestampSizeAndWeight())) {
      expect(Number.isInteger(value), `${field} should be a whole number`).toBe(true);
      expect(value, `${field} should be positive`).toBeGreaterThan(0);
    }
    expect(blockService.getPreviousBlockHash()).toMatch(formats.hex64);
  });

  test('Transactions: block txids are unique 64-hex IDs and match tx_count', async ({ request }) => {
    const blockService = new BlockService(request);
    await blockService.init(historicalBlock.hash);
    expect(blockService.getStatusCode(), blockService.describe()).toBe(200);

    const blockTxidsService = new BlockTxidsService(request);
    await blockTxidsService.init(historicalBlock.hash);

    expect(blockTxidsService.getStatusCode(), blockTxidsService.describe()).toBe(200);
    expect(Array.isArray(blockTxidsService.getTxids()), 'response should be a list').toBe(true);
    for (const txid of blockTxidsService.getTxids()) {
      expect(txid).toMatch(formats.hex64);
    }
    expect(blockTxidsService.getUniqueCount(), 'txids should be unique').toBe(blockTxidsService.getCount());
    expect(blockTxidsService.getCount()).toBe(blockService.getTxCount());
  });
});
