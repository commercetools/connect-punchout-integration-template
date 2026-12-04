import { createErrorHandler, toPublicResponse } from '@core/libs/fastify/error-handler.js';
import type { ApiKeyAuthenticationHook } from '@core/libs/security/authentication/api-key.hook.js';
import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import {
  PunchoutGatewaySessionDraft,
  type PunchoutGatewaySessionDto,
} from '@punchout-gateway/dtos/punchout-session.dto.js';
import {
  PunchoutGatewayPurchaseOrderDraft,
  type PunchoutGatewayPurchaseOrderDto,
} from '@punchout-gateway/dtos/purchase-order.dto.js';
import type { PunchoutGatewayService } from '@punchout-gateway/punchout-gateway.service.js';

export type PunchoutGatewayRouteOptions = {
  apiKeyAuthHook: ApiKeyAuthenticationHook;
  punchoutGatewayService: PunchoutGatewayService;
};

/**
 * The routes the gateway calls, authenticated with the gateway's API key. Errors are answered in the commercetools
 * error format, with a generic message for a commercetools error or a 5xx, since the gateway is a third party; a session
 * that cannot be created carries the merchant's error page as `errorUrl` in its error entry.
 */
export const punchoutGatewayRoute: FastifyPluginAsyncTypebox<PunchoutGatewayRouteOptions> = async (fastify, opts) => {
  fastify.post<{ Body: PunchoutGatewaySessionDraft; Reply: PunchoutGatewaySessionDto }>(
    '/sessions',
    {
      onRequest: [opts.apiKeyAuthHook.authenticate()],
      errorHandler: createErrorHandler(toPublicResponse),
      schema: {
        body: PunchoutGatewaySessionDraft,
      },
    },
    async (request) => {
      return opts.punchoutGatewayService.createPunchoutSession(request.body);
    },
  );

  fastify.post<{ Body: PunchoutGatewayPurchaseOrderDraft; Reply: PunchoutGatewayPurchaseOrderDto }>(
    '/purchase-orders',
    {
      onRequest: [opts.apiKeyAuthHook.authenticate()],
      errorHandler: createErrorHandler(toPublicResponse),
      schema: {
        body: PunchoutGatewayPurchaseOrderDraft,
      },
    },
    async (request) => {
      return opts.punchoutGatewayService.createPurchaseOrder(request.body);
    },
  );
};
