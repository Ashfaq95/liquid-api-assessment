import { config as loadEnv } from 'dotenv';
import path from 'node:path';

loadEnv({ path: path.resolve(__dirname, '..', '..', '.env'), quiet: true });

export function readText(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing setting ${name}. Add it to the .env file in the project root.`);
  }
  return value;
}

export function readNonNegativeInteger(name: string): number {
  const raw = readText(name);
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${name} must be a whole number >= 0, but was "${raw}"`);
  }
  return value;
}

export const apiConfig = {
  baseUrl: readText('LIQUID_API_BASE_URL').replace(/\/+$/, ''),
  requestTimeoutMs: readNonNegativeInteger('API_TIMEOUT_MS'),
  maxRetries: readNonNegativeInteger('API_MAX_RETRIES'),
  retryDelayMs: readNonNegativeInteger('API_RETRY_DELAY_MS'),
  maxRetryAfterMs: readNonNegativeInteger('API_MAX_RETRY_AFTER_MS'),
  testTimeoutMs: readNonNegativeInteger('TEST_TIMEOUT_MS'),
} as const;
