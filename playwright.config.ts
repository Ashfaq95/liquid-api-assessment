import { defineConfig } from '@playwright/test';
import { apiConfig } from './src/config/config.ts';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  retries: 0,
  timeout: apiConfig.testTimeoutMs,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'reports/html', open: 'never' }],
    ['./src/config/summary-reporter.ts', { outputFile: 'docs/test-report-summary.md' }],
  ],
});
