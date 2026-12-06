import { expect, test } from '@playwright/test';
import TipHeightService from '../../src/http-clients/tip-height/tip-height.service';
import { formats, historicalBlock } from '../../src/test-data';

test.describe('Chain tip', () => {
  test('Changing data: tip height is a positive whole number, never compared with a fixed value', async ({
    request,
  }) => {
    const tipHeightService = new TipHeightService(request);
    await tipHeightService.init();

    expect(tipHeightService.getStatusCode(), tipHeightService.describe()).toBe(200);
    expect(tipHeightService.getContentType()).toContain('text/plain');
    expect(tipHeightService.getTipHeightText()).toMatch(formats.positiveWholeNumber);
    expect(Number.isSafeInteger(tipHeightService.getTipHeight())).toBe(true);
    // A lower bound, not a fixed value: the historical block exists, so the tip cannot be below it.
    expect(tipHeightService.getTipHeight()).toBeGreaterThanOrEqual(historicalBlock.height);
  });
});
