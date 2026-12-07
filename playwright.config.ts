import { defineConfig } from '@playwright/test';
import { apiConfig } from './src/config.ts';

export default defineConfig({
  testDir: './tests',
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
