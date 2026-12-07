import type { ApiResponse } from './http-client';

export default abstract class BaseService<TBody> {
  private response?: ApiResponse<TBody>;
  private body?: TBody;

  protected setResponse(response: ApiResponse<TBody>): void {
    this.response = response;
    this.body = undefined;
  }

  protected getResponse(): ApiResponse<TBody> {
    if (!this.response) {
      throw new Error(`${this.constructor.name} has no response yet. Call load() first.`);
    }
    return this.response;
  }

  protected getBody(): TBody {
    this.body ??= this.getResponse().json();
    return this.body;
  }

  getStatusCode(): number {
    return this.getResponse().status;
  }

  getContentType(): string {
    return this.getResponse().headers['content-type'] ?? '';
  }

  getBodyText(): string {
    return this.getResponse().bodyText;
  }

  getResponseSummary(): string {
    return this.getResponse().summary();
  }
}
