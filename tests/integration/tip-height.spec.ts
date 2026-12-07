import { expect, test } from '@playwright/test';
import TipHeightService from '../../src/http-clients/tip-height/tip-height.service';
import { formats } from '../../src/test-data';

test.describe('Tip height', () => {
  test('Changing data: tip height is a positive whole number, not a fixed value', async ({ request }) => {
    const tipHeightService = new TipHeightService(request);
    await tipHeightService.init();

    expect(tipHeightService.getStatusCode(), tipHeightService.getResponseSummary()).toBe(200);
    expect(tipHeightService.getContentType()).toContain('text/plain');
    expect(tipHeightService.getTipHeightText()).toMatch(formats.positiveWholeNumber);
    expect(Number.isSafeInteger(tipHeightService.getTipHeight())).toBe(true);
  });
});
