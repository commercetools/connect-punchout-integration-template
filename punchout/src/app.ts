import { CommercetoolsClient } from '@core/clients/commercetools/commercetools.client.js';
import { MerchantClient } from '@core/clients/merchant.client.js';
import { getConfig } from '@core/config/config.js';
import { currentCorrelationId } from '@core/libs/fastify/context/correlation-id.plugin.js';
import { ApiKeyAuthenticationHook } from '@core/libs/security/authentication/api-key.hook.js';
import { PunchoutService } from '@core/services/punchout.service.js';
import { PunchoutGatewayClient } from '@punchout-gateway/clients/punchout-gateway.client.js';
import { getPunchoutGatewayConfig } from '@punchout-gateway/punchout-gateway.config.js';
import { PunchoutGatewayService } from '@punchout-gateway/punchout-gateway.service.js';

/**
 * Every instance the connector runs on, created once and shared: the server and the Connect scripts take what they
 * need from here.
 */
export type App = {
  clients: {
    commercetools: CommercetoolsClient;
    merchant: MerchantClient;
    punchoutGateway: PunchoutGatewayClient;
  };

  services: {
    punchout: PunchoutService;
    punchoutGateway: PunchoutGatewayService;
  };

  hooks: {
    merchantAuthentication: ApiKeyAuthenticationHook;
    punchoutGatewayAuthentication: ApiKeyAuthenticationHook;
  };
};

/**
 * Creates every instance, wiring each one to what it depends on, with the configuration from the environment.
 *
 * @throws ErrorConfiguration naming every missing or invalid environment variable.
 */
export const createApp = (): App => {
  const core = getConfig();
  const punchoutGateway = getPunchoutGatewayConfig();

  const clients = {
    commercetools: new CommercetoolsClient({
      projectKey: core.projectKey,
      clientId: core.clientId,
      clientSecret: core.clientSecret,
      scope: core.scope,
      authUrl: core.authUrl,
      apiUrl: core.apiUrl,
      sessionUrl: core.sessionUrl,
      correlationId: currentCorrelationId,
    }),
    merchant: new MerchantClient({
      hmacKey: core.merchantOutboundHmacKey,
      timeoutMs: core.merchantTimeoutMs,
      correlationId: currentCorrelationId,
    }),
    punchoutGateway: new PunchoutGatewayClient({
      apiUrl: punchoutGateway.apiUrl,
      apiKey: punchoutGateway.outboundApiKey,
      timeoutMs: punchoutGateway.timeoutMs,
    }),
  };

  const punchoutGatewayService: PunchoutGatewayService = new PunchoutGatewayService({
    punchoutGatewayClient: clients.punchoutGateway,
    merchantErrorUrl: core.merchantErrorUrl,
    punchoutService: () => punchoutService,
  });

  const punchoutService: PunchoutService = new PunchoutService({
    commercetoolsClient: clients.commercetools,
    merchantClient: clients.merchant,
    punchoutGatewayService,
  });

  const hooks = {
    merchantAuthentication: new ApiKeyAuthenticationHook(core.merchantInboundApiKey),
    punchoutGatewayAuthentication: new ApiKeyAuthenticationHook(punchoutGateway.inboundApiKey),
  };

  return {
    clients,
    services: {
      punchout: punchoutService,
      punchoutGateway: punchoutGatewayService,
    },
    hooks,
  };
};
