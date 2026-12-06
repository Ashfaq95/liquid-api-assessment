import type { ApiResponse } from './http-client';

/**
 * Shared logic for every *.service.ts file:
 *  - holds the response loaded by init(), so later methods read it without new requests
 *  - gives access to the status code, content type and raw body (used by error tests)
 */
export default abstract class BaseService<TBody> {
  private response: ApiResponse<TBody> | null = null;
  private parsedBody: TBody | undefined;

  /** Called by each service's init() with the response from its client. */
  protected setResponse(response: ApiResponse<TBody>): void {
    this.response = response;
    this.parsedBody = undefined;
  }

  protected getResponse(): ApiResponse<TBody> {
    if (!this.response) {
      throw new Error(`${this.constructor.name} not initialized. Call init() first.`);
    }
    return this.response;
  }

  /** The parsed JSON body (parsed once, then reused). */
  protected getBody(): TBody {
    this.parsedBody ??= this.getResponse().json();
    return this.parsedBody;
  }

  getStatusCode(): number {
    return this.getResponse().status;
  }

  getContentType(): string {
    return this.getResponse().headers['content-type'] ?? '';
  }

  /** The raw body text. For error responses this is the error message, e.g. "Invalid hex string". */
  getBodyText(): string {
    return this.getResponse().bodyText;
  }

  /** One-line summary of the request and response, for assertion messages. */
  describe(): string {
    return this.getResponse().describe();
  }
}
