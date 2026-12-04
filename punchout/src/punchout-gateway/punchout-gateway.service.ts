import type { PunchoutGatewayService as PunchoutGatewayPort } from '@core/gateway/gateway.service.type.js';
import { ErrorInvalidInput, ErrorInvalidOperation, ErrorNotFound } from '@core/libs/errors/app.error.js';
import type { PunchoutService } from '@core/services/punchout.service.js';
import type { PunchoutCart, PunchoutCartResult, PunchoutSession } from '@core/services/types/punchout.type.js';
import type { PunchoutGatewayClient } from '@punchout-gateway/clients/punchout-gateway.client.js';
import { convertPunchoutSessionDraft } from '@punchout-gateway/converters/punchout-session.converter.js';
import { convertPurchaseOrder } from '@punchout-gateway/converters/purchase-order.converter.js';
import { convertReturnCart } from '@punchout-gateway/converters/return-cart.converter.js';
import type {
  PunchoutGatewaySessionDraft,
  PunchoutGatewaySessionDto,
} from '@punchout-gateway/dtos/punchout-session.dto.js';
import type {
  PunchoutGatewayPurchaseOrderDraft,
  PunchoutGatewayPurchaseOrderDto,
} from '@punchout-gateway/dtos/purchase-order.dto.js';
import { ErrorCreatePunchoutSession } from '@punchout-gateway/errors/create-punchout-session.error.js';

/**
 * The message the gateway gets when a session cannot be created for a reason the connector does not know.
 */
const SESSION_NOT_CREATED_MESSAGE = 'The punchout session could not be created';

export type PunchoutGatewayServiceOpts = {
  punchoutGatewayClient: PunchoutGatewayClient;

  merchantErrorUrl: string;

  punchoutService: () => PunchoutService;
};

/**
 * The punchout gateway, both ways: it converts what the gateway sends into the connector's types and hands it to core,
 * and converts what core sends back into the gateway's format and calls the gateway through the client.
 */
export class PunchoutGatewayService implements PunchoutGatewayPort {
  private readonly punchoutGatewayClient: PunchoutGatewayClient;
  private readonly merchantErrorUrl: string;
  private readonly punchoutService: () => PunchoutService;

  /**
   * @param opts the gateway client, the merchant's error page and core's PunchOut service.
   */
  constructor(opts: PunchoutGatewayServiceOpts) {
    this.punchoutGatewayClient = opts.punchoutGatewayClient;
    this.merchantErrorUrl = opts.merchantErrorUrl;
    this.punchoutService = opts.punchoutService;
  }

  /**
   * Opens a punchout session from the gateway's session request and answers the start URL.
   *
   * @throws ErrorCreatePunchoutSession when the session cannot be created, such as when no customer matches the buyer
   * or the merchant refuses it.
   */
  async createPunchoutSession(request: PunchoutGatewaySessionDraft): Promise<PunchoutGatewaySessionDto> {
    const draft = convertPunchoutSessionDraft(request);

    try {
      const { startUrl } = await this.punchoutService().createPunchoutSession(draft);

      return { startUrl };
    } catch (error: unknown) {
      throw this.convertCreatePunchoutSessionError(error, draft.externalSessionId);
    }
  }

  /**
   * Hands the gateway's purchase order to core and answers the order number, or the order id when it has none.
   *
   * @throws ErrorInvalidOperation or ErrorInvalidInput when core or the merchant refuses the purchase order, which the
   * route answers as a 400.
   * @throws ErrorBadGateway when the merchant fails, which the route answers as a 502.
   * @throws CommercetoolsApiError when commercetools answers an error, which the route answers with commercetools' status.
   */
  async createPurchaseOrder(request: PunchoutGatewayPurchaseOrderDraft): Promise<PunchoutGatewayPurchaseOrderDto> {
    const purchaseOrder = convertPurchaseOrder(request);

    const { orderId } = await this.punchoutService().createPurchaseOrder(purchaseOrder);

    return { orderId };
  }

  /**
   * Posts the return cart to the session's return cart path and answers the gateway's redirect URL.
   *
   * @throws PunchoutGatewayRefusalError, answered as a PunchoutGatewayRefusal, when the gateway refuses the return cart with a
   * 4xx.
   * @throws ErrorBadGateway when the gateway cannot be reached.
   * @throws ErrorGeneral when the gateway fails.
   */
  async sendCart(session: PunchoutSession, cart: PunchoutCart): Promise<PunchoutCartResult> {
    const returnCart = convertReturnCart(cart);
    const response = await this.punchoutGatewayClient.sendReturnCart(session.externalSessionId, returnCart);

    return { redirectUrl: response.redirectUrl };
  }

  /**
   * The error the gateway gets when a session cannot be created: a known reason for an error about the buyer, else a
   * fixed message. The original error is kept only as the logged cause, since its message can come from commercetools,
   * from the network or from a response the connector could not read.
   */
  private convertCreatePunchoutSessionError(error: unknown, gatewaySessionId: string): ErrorCreatePunchoutSession {
    if (error instanceof ErrorInvalidInput) {
      return new ErrorCreatePunchoutSession(error.message, this.buildErrorUrl('missing_buyer_identity'), {
        privateFields: { gatewaySessionId },
        cause: error,
      });
    }

    if (error instanceof ErrorNotFound) {
      return new ErrorCreatePunchoutSession(
        'The buyer is not a customer of the merchant',
        this.buildErrorUrl('unknown_buyer'),
        { privateFields: { gatewaySessionId }, cause: error },
      );
    }

    if (error instanceof ErrorInvalidOperation) {
      return new ErrorCreatePunchoutSession(error.message, this.buildErrorUrl('buyer_refused'), {
        privateFields: { gatewaySessionId },
        cause: error,
      });
    }

    return new ErrorCreatePunchoutSession(SESSION_NOT_CREATED_MESSAGE, this.buildErrorUrl('unknown_error'), {
      privateFields: { gatewaySessionId },
      cause: error,
    });
  }

  /**
   * The merchant's error page for one kind of failure, such as `unknown_buyer`.
   */
  private buildErrorUrl(errorType: string): string {
    const errorUrl = new URL(this.merchantErrorUrl);
    errorUrl.searchParams.set('error', errorType);

    return errorUrl.toString();
  }
}
