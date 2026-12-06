import { defineConfig } from '@playwright/test';
import { apiConfig } from './src/config.ts';

/**
 * Playwright is used only as an API test runner: no browsers are launched or needed.
 *
 * - workers: 1 keeps traffic to the public service low and lets all tests share the cache
 *   of stable lookups (see src/core/http-client.ts).
 * - retries: 0 so an assertion failure is never hidden by a re-run. Transient
 *   service problems are retried at the HTTP layer instead (see src/core/http-client.ts).
 * - timeout: one test may make a few requests, each of which may be retried.
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: !!process.env.CI,
  timeout: apiConfig.testTimeoutMs,
  outputDir: './test-results',
  reporter: [
    ['list'],
    ['html', { outputFolder: 'reports/html', open: 'never' }],
    ['./src/summary-reporter.ts', { outputFile: 'docs/test-report-summary.md' }],
  ],
});
