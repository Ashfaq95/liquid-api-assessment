import { test, type APIRequestContext } from '@playwright/test';
import { setTimeout as sleep } from 'node:timers/promises';
import { apiConfig } from '../config/config';

export const SERVICE_FAILURE_PREFIX = '[SERVICE FAILURE]';

const RETRYABLE_STATUSES = [502, 503, 504];
const RATE_LIMITED_STATUS = 429;

const responseCache = new Map<string, ApiResponse>();

export class ServiceFailureError extends Error {
  constructor(message: string) {
    super(`${SERVICE_FAILURE_PREFIX} ${message} (at ${new Date().toISOString()})`);
    this.name = 'ServiceFailureError';
  }
}

export class ApiResponse<TBody = unknown> {
  constructor(
    readonly url: string,
    readonly status: number,
    readonly headers: Record<string, string>,
    readonly bodyText: string,
    readonly durationMs: number,
    readonly attempt: number,
  ) {}

  json(): TBody {
    try {
      return JSON.parse(this.bodyText) as TBody;
    } catch {
      throw new Error(`Expected a JSON body from ${this.summary()}`);
    }
  }

  summary(): string {
    const body = this.bodyText.length > 200 ? `${this.bodyText.slice(0, 200)}...` : this.bodyText;
    return `GET ${this.url} -> ${this.status} | body: ${body}`;
  }
}

export async function httpGet<TBody>(request: APIRequestContext, path: string): Promise<ApiResponse<TBody>> {
  const url = apiConfig.baseUrl + path;
  const maxAttempts = apiConfig.maxRetries + 1;

  for (let attempt = 1; ; attempt++) {
    const canRetry = attempt < maxAttempts;

    let response: ApiResponse<TBody>;
    try {
      response = await sendGet<TBody>(request, url, attempt);
    } catch (error) {
      const reason = firstLine(error);
      if (!canRetry) {
        throw new ServiceFailureError(`GET ${url} failed after ${attempt} attempt(s): ${reason}`);
      }
      console.warn(`[api] retry: GET ${url} attempt ${attempt} failed (${reason})`);
      await sleep(apiConfig.retryDelayMs * attempt);
      continue;
    }

    await logResponse(response);

    if (response.status === RATE_LIMITED_STATUS) {
      const retryAfter = response.headers['retry-after'] ?? 'not given';
      throw new ServiceFailureError(`Rate limited (429) on GET ${url}. Retry-After: ${retryAfter}`);
    }

    if (!RETRYABLE_STATUSES.includes(response.status)) {
      return response;
    }

    const waitMs = getRetryWaitMs(response, attempt);
    if (!canRetry || waitMs === undefined) {
      throw new ServiceFailureError(`Service unavailable: ${response.summary()}`);
    }
    console.warn(`[api] retry: GET ${url} returned ${response.status}, waiting ${waitMs} ms`);
    await sleep(waitMs);
  }
}

export async function httpGetCached<TBody>(request: APIRequestContext, path: string): Promise<ApiResponse<TBody>> {
  const cached = responseCache.get(path);
  if (cached) {
    await logResponse(cached, true);
    return cached as ApiResponse<TBody>;
  }

  const response = await httpGet<TBody>(request, path);
  if (response.status === 200) {
    responseCache.set(path, response);
  }
  return response;
}

async function sendGet<TBody>(request: APIRequestContext, url: string, attempt: number): Promise<ApiResponse<TBody>> {
  const startedAt = Date.now();
  const response = await request.get(url, { timeout: apiConfig.requestTimeoutMs, failOnStatusCode: false });
  const bodyText = await response.text();
  return new ApiResponse<TBody>(url, response.status(), response.headers(), bodyText, Date.now() - startedAt, attempt);
}

function getRetryWaitMs(response: ApiResponse, attempt: number): number | undefined {
  const retryAfterSeconds = Number(response.headers['retry-after']);
  if (!Number.isFinite(retryAfterSeconds) || retryAfterSeconds < 0) {
    return apiConfig.retryDelayMs * attempt;
  }

  const waitMs = retryAfterSeconds * 1000;
  return waitMs <= apiConfig.maxRetryAfterMs ? waitMs : undefined;
}

function firstLine(error: unknown): string {
  return error instanceof Error ? error.message.split('\n')[0] : String(error);
}

async function logResponse(response: ApiResponse, fromCache = false): Promise<void> {
  const notes = [`${response.durationMs} ms`];
  if (fromCache) notes.push('reused from cache');
  if (response.attempt > 1) notes.push(`attempt ${response.attempt}`);
  console.log(`[api] GET ${response.url} -> ${response.status} (${notes.join(', ')})`);

  const testInfo = getCurrentTestInfo();
  if (!testInfo) return;

  const details = {
    request: { method: 'GET', url: response.url },
    response: {
      status: response.status,
      durationMs: response.durationMs,
      attempt: response.attempt,
      fromCache,
      headers: response.headers,
      body: response.bodyText,
    },
  };
  await testInfo.attach(`GET ${new URL(response.url).pathname} -> ${response.status}`, {
    contentType: 'application/json',
    body: JSON.stringify(details, null, 2),
  });
}

function getCurrentTestInfo() {
  try {
    return test.info();
  } catch {
    return undefined;
  }
}
