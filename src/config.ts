import { config as loadEnv } from 'dotenv';
import path from 'node:path';

/**
 * Runtime settings, read from the .env file in the project root.
 * A variable already set in the shell wins over .env, so one run can be changed
 * without editing the file, for example:
 *
 *   API_TIMEOUT_MS=30000 npm test
 */
loadEnv({ path: path.resolve(__dirname, '..', '.env'), quiet: true });

function readText(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing setting ${name}. Add it to the .env file in the project root.`);
  }
  return value;
}

function readWholeNumber(name: string): number {
  const raw = readText(name);
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${name} must be a whole number >= 0, but was "${raw}"`);
  }
  return value;
}

export const apiConfig = {
  /** API base URL. A trailing slash is removed so paths can start with "/". */
  baseUrl: readText('LIQUID_API_BASE_URL').replace(/\/+$/, ''),

  /** Maximum time for one HTTP attempt before it is treated as a network failure. */
  requestTimeoutMs: readWholeNumber('API_TIMEOUT_MS'),

  /** Extra attempts for transient service problems only (network error, timeout, 502/503/504). */
  maxRetries: readWholeNumber('API_MAX_RETRIES'),

  /** Wait before a retry; multiplied by the attempt number. */
  retryDelayMs: readWholeNumber('API_RETRY_DELAY_MS'),

  /** A Retry-After longer than this is not waited for: the run stops and reports it instead. */
  maxRetryAfterMs: readWholeNumber('API_MAX_RETRY_AFTER_MS'),

  /** Whole-test limit. Covers a few requests per test, each with its retries. */
  testTimeoutMs: readWholeNumber('TEST_TIMEOUT_MS'),
} as const;
