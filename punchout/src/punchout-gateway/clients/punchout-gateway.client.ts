import { ErrorBadGateway, ErrorGeneral } from '@core/libs/errors/app.error.js';
import { fetchWithRetry, type RetryOpts } from '@core/libs/http/fetch-with-retry.js';
import { API_KEY_HEADER } from '@core/libs/security/authentication/api-key.hook.js';
import type {
  PunchoutGatewayReturnCart,
  PunchoutGatewayReturnCartResponse,
} from '@punchout-gateway/clients/types/return-cart.type.js';
import { PunchoutGatewayRefusalError } from '@punchout-gateway/errors/punchout-gateway-refusal.error.js';

export type PunchoutGatewayClientOpts = {
  /**
   * The gateway's API, such as `https://api.punchout-gateway.example`.
   */
  apiUrl: string;

  /**
   * The key the connector sends in the `x-api-key` header, issued by the gateway.
   */
  apiKey: string;

  /**
   * How long a call may take before it is abandoned.
   */
  timeoutMs: number;

  /**
   * How a call is sent again when the gateway answers 503. The defaults of `RetryOpts` when left out.
   */
  retry?: RetryOpts;
};

/**
 * The calls the connector makes to the gateway, in the gateway's format. Converting from and to the connector's types
 * is `PunchoutGatewayService`'s job.
 */
export class PunchoutGatewayClient {
  private readonly apiUrl: string;
  private readonly apiKey: string;
  private readonly timeoutMs: number;
  private readonly retry: RetryOpts | undefined;

  /**
   * @param opts the gateway's API URL and key, the timeout of each call and how to retry a 503.
   */
  constructor(opts: PunchoutGatewayClientOpts) {
    this.apiUrl = opts.apiUrl;
    this.apiKey = opts.apiKey;
    this.timeoutMs = opts.timeoutMs;
    this.retry = opts.retry;
  }

  /**
   * Posts the return cart to the session's return cart path, handing the cart back to the buyer's e-procurement system.
   *
   * @param externalSessionId the gateway's own reference for the session.
   * @param returnCart the return cart, in the gateway's format.
   * @throws PunchoutGatewayRefusalError with the status and the body when the gateway refuses with a 4xx.
   * @throws ErrorBadGateway when the gateway cannot be reached.
   * @throws ErrorGeneral when the gateway answers any other error status, such as a 5xx, or still answers 503 after
   * the retries.
   */
  async sendReturnCart(
    externalSessionId: string,
    returnCart: PunchoutGatewayReturnCart,
  ): Promise<PunchoutGatewayReturnCartResponse> {
    const returnCartPath = `/sessions/${encodeURIComponent(externalSessionId)}/return-cart`;

    return this.post<PunchoutGatewayReturnCartResponse>(this.resourceUrl(returnCartPath), returnCart);
  }

  /**
   * Posts a JSON body and answers the JSON the gateway replies with. A 503 is sent again with an exponential backoff.
   */
  private async post<T>(url: string, body: unknown): Promise<T> {
    const response = await fetchWithRetry(
      url,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json',
          [API_KEY_HEADER]: this.apiKey,
        },
        body: JSON.stringify(body),
      },
      this.timeoutMs,
      this.retry,
    ).catch((error: unknown) => {
      throw new ErrorBadGateway('There was a problem reaching the punchout gateway', {
        cause: error,
        privateFields: { url },
      });
    });

    if (response.status >= 400 && response.status < 500) {
      throw new PunchoutGatewayRefusalError(response.status, await this.readBody(response));
    }

    if (!response.ok) {
      throw new ErrorGeneral(`The punchout gateway failed the call with ${response.status}`, {
        privateFields: { url, status: response.status, body: await response.text() },
      });
    }

    return (await response.json()) as T;
  }

  /**
   * The body of a response, parsed when it is JSON, else as text.
   */
  private async readBody(response: Response): Promise<unknown> {
    const text = await response.text();

    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }

  /**
   * The absolute URL of a gateway resource.
   */
  private resourceUrl(path: string): string {
    return `${this.apiUrl.replace(/\/+$/, '')}${path}`;
  }
}
