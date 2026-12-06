import { test, type APIRequestContext } from '@playwright/test';
import { setTimeout as sleep } from 'node:timers/promises';
import { apiConfig } from '../config';

/**
 * The one place that sends HTTP requests. Every *.client.ts file uses it, so timeouts,
 * retries, logging and caching work the same for every API.
 */

/** Added to every service failure, so the summary report can count them separately. */
export const SERVICE_FAILURE_PREFIX = '[SERVICE FAILURE]';

/** The service itself failed (network error, timeout, 429, 502/503/504). Not a data problem. */
export class ServiceFailureError extends Error {
  constructor(message: string) {
    super(`${SERVICE_FAILURE_PREFIX} ${message} (at ${new Date().toISOString()})`);
    this.name = 'ServiceFailureError';
  }
}

/** A fully read response, so it can be logged, cached and asserted on. */
export class ApiResponse<TBody = unknown> {
  constructor(
    readonly url: string,
    readonly status: number,
    readonly headers: Record<string, string>,
    readonly bodyText: string,
    readonly durationMs: number,
    readonly attempt: number,
  ) {}

  /** Parses the body as JSON. Invalid JSON is a data problem, so it fails as a normal error. */
  json(): TBody {
    try {
      return JSON.parse(this.bodyText) as TBody;
    } catch {
      throw new Error(`Expected a JSON body from ${this.describe()}`);
    }
  }

  /** One-line summary used in assertion messages. */
  describe(): string {
    const excerpt = this.bodyText.length > 200 ? `${this.bodyText.slice(0, 200)}…` : this.bodyText;
    return `GET ${this.url} -> ${this.status} | body: ${excerpt}`;
  }
}

/** Gateway errors that usually clear up quickly, so a short retry is reasonable. */
const RETRYABLE_STATUSES = new Set([502, 503, 504]);

/** Responses for data that never changes, shared by all tests in the same worker. */
const cachedResponses = new Map<string, ApiResponse>();

/**
 * Sends a GET request and returns the response, whatever its status.
 * - Retries network errors, timeouts and 502/503/504 (up to API_MAX_RETRIES times).
 * - Never retries 4xx or 500: those are real answers for the test to assert on.
 * - Stops at once on 429 (rate limit) and reports Retry-After.
 */
export async function httpGet<TBody>(request: APIRequestContext, path: string): Promise<ApiResponse<TBody>> {
  const url = `${apiConfig.baseUrl}${path}`;
  const totalAttempts = apiConfig.maxRetries + 1;

  for (let attempt = 1; ; attempt++) {
    const startedAt = Date.now();
    let response: ApiResponse<TBody>;

    try {
      const raw = await request.get(url, { timeout: apiConfig.requestTimeoutMs, failOnStatusCode: false });
      response = new ApiResponse<TBody>(url, raw.status(), raw.headers(), await raw.text(), Date.now() - startedAt, attempt);
    } catch (error) {
      const reason = error instanceof Error ? error.message.split('\n')[0] : String(error);
      if (attempt < totalAttempts) {
        console.warn(`[api] retry: GET ${url} attempt ${attempt} failed (${reason})`);
        await sleep(apiConfig.retryDelayMs * attempt);
        continue;
      }
      throw new ServiceFailureError(`GET ${url} failed after ${attempt} attempt(s): ${reason}`);
    }

    await logResponse(response);

    if (response.status === 429) {
      const retryAfter = response.headers['retry-after'] ?? 'not given';
      throw new ServiceFailureError(`Rate limited (429) on GET ${url}. Retry-After: ${retryAfter}. Stopped without retrying.`);
    }

    if (RETRYABLE_STATUSES.has(response.status)) {
      const waitMs = retryWaitMs(response, attempt);
      if (attempt < totalAttempts && waitMs !== undefined) {
        console.warn(`[api] retry: GET ${url} returned ${response.status}; waiting ${waitMs} ms`);
        await sleep(waitMs);
        continue;
      }
      throw new ServiceFailureError(`Service unavailable: ${response.describe()}`);
    }

    return response;
  }
}

/**
 * Like httpGet(), but reuses an earlier successful (200) response for the same path.
 * Use ONLY for data that cannot change (for example a historical block by hash),
 * never for the chain tip or for error responses.
 */
export async function httpGetCached<TBody>(request: APIRequestContext, path: string): Promise<ApiResponse<TBody>> {
  const cached = cachedResponses.get(path);
  if (cached) {
    await logResponse(cached, true);
    return cached as ApiResponse<TBody>;
  }

  const response = await httpGet<TBody>(request, path);
  if (response.status === 200) cachedResponses.set(path, response);
  return response;
}

/**
 * Logs a response as one console line, and attaches the full request and response
 * to the HTML report when a test is running.
 */
async function logResponse(response: ApiResponse, fromCache = false): Promise<void> {
  const notes = [`${response.durationMs} ms`];
  if (fromCache) notes.push('reused from cache');
  if (response.attempt > 1) notes.push(`attempt ${response.attempt}`);
  console.log(`[api] GET ${response.url} -> ${response.status} (${notes.join(', ')})`);

  let testInfo;
  try {
    testInfo = test.info();
  } catch {
    return; // Not inside a running test: console line only.
  }
  await testInfo.attach(`GET ${new URL(response.url).pathname} -> ${response.status}`, {
    contentType: 'application/json',
    body: JSON.stringify(
      {
        request: { method: 'GET', url: response.url },
        response: {
          status: response.status,
          durationMs: response.durationMs,
          attempt: response.attempt,
          fromCache,
          headers: response.headers,
          body: response.bodyText,
        },
      },
      null,
      2,
    ),
  });
}

/**
 * Uses the service's Retry-After when it sends one. Returns undefined when the requested
 * wait is longer than API_MAX_RETRY_AFTER_MS, so the caller stops instead of waiting.
 */
function retryWaitMs(response: ApiResponse, attempt: number): number | undefined {
  const seconds = Number(response.headers['retry-after']);
  if (!Number.isFinite(seconds) || seconds < 0) return apiConfig.retryDelayMs * attempt;
  const waitMs = seconds * 1000;
  return waitMs <= apiConfig.maxRetryAfterMs ? waitMs : undefined;
}
