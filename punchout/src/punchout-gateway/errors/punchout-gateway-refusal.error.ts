import { AppError } from '@core/libs/errors/app.error.js';

/**
 * The reason the gateway gives in the body of a refusal, in its `message`, or undefined when the body is not a JSON
 * object or gives none.
 */
const reasonOf = (body: unknown): string | undefined => {
  if (typeof body !== 'object' || body === null) {
    return undefined;
  }

  const { message } = body as Record<string, unknown>;

  return typeof message === 'string' && message.trim() !== '' ? message.trim() : undefined;
};

/**
 * The gateway refused what a call asked, with a 4xx, such as a return cart it does not accept. It is answered as a
 * `PunchoutGatewayRefusal` with a 400, with the reason the gateway gave when its body has one, else a generic message
 * with the status. The whole body is only logged, next to the status.
 */
export class PunchoutGatewayRefusalError extends AppError {
  readonly status: number;
  readonly body: unknown;

  /**
   * @param status the 4xx status the gateway answered.
   * @param body the response body, parsed when it is JSON, else as text.
   */
  constructor(status: number, body: unknown) {
    const reason = reasonOf(body);

    super(
      'PunchoutGatewayRefusal',
      400,
      reason
        ? `The punchout gateway refused the call: ${reason}`
        : `The punchout gateway refused the call with ${status}`,
      { privateFields: { status, body } },
    );
    this.status = status;
    this.body = body;
  }
}
