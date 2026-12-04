import { CommercetoolsApiError } from '@core/clients/commercetools/errors/commercetools-api.error.js';
import { ErrorInvalidInput, ErrorNotFound } from '@core/libs/errors/app.error.js';
import { PunchoutGatewayClient } from '@punchout-gateway/clients/punchout-gateway.client.js';
import { PunchoutGatewayService } from '@punchout-gateway/punchout-gateway.service.js';
import { PUNCHOUT_GATEWAY_INBOUND_API_KEY } from '@tests/helpers/config.helper.js';
import { aPurchaseOrder, aSessionRequest } from '@tests/helpers/punchout-gateway.fixtures.js';
import { aConnector, aPunchoutService, createTestServer, fakeLogger } from '@tests/helpers/server.helper.js';

const auth = { 'x-api-key': PUNCHOUT_GATEWAY_INBOUND_API_KEY };

const app = async () => {
  const logger = fakeLogger();
  const punchoutService = aPunchoutService({ logger });

  vi.spyOn(punchoutService, 'createPunchoutSession').mockResolvedValue({
    startUrl: 'https://shop.test/punchout/start?session=ses-1',
  });
  vi.spyOn(punchoutService, 'createPurchaseOrder').mockResolvedValue({ orderId: 'order-1' });

  const punchoutGatewayService = new PunchoutGatewayService({
    punchoutGatewayClient: new PunchoutGatewayClient({
      apiUrl: 'https://api.punchout-gateway.test',
      apiKey: 'gateway-outbound-api-key',
      timeoutMs: 1_000,
    }),
    merchantErrorUrl: 'https://shop.test/punchout/error',
    punchoutService: () => punchoutService,
  });

  const server = await createTestServer(logger, aConnector({ punchoutService, punchoutGatewayService }));

  return { server, punchoutService };
};

describe('POST /punchout-gateway/sessions', () => {
  test('it should create a session from the mapped request and answer the start url', async () => {
    // Arrange
    const { server, punchoutService } = await app();

    // Act
    const response = await server.inject({
      method: 'POST',
      url: '/punchout-gateway/sessions',
      headers: auth,
      payload: aSessionRequest(),
    });

    // Assert
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ startUrl: 'https://shop.test/punchout/start?session=ses-1' });
    expect(punchoutService.createPunchoutSession).toHaveBeenCalledWith(
      expect.objectContaining({ externalSessionId: 'ABCD1234efg567' }),
    );
  });

  test('it should accept a session request without an operation and create the session', async () => {
    // Arrange
    const { server, punchoutService } = await app();
    const payload = aSessionRequest();
    delete payload.operation;

    // Act
    const response = await server.inject({
      method: 'POST',
      url: '/punchout-gateway/sessions',
      headers: auth,
      payload,
    });

    // Assert
    expect(response.statusCode).toBe(200);
    expect(punchoutService.createPunchoutSession).toHaveBeenCalledWith(
      expect.objectContaining({ operation: 'create' }),
    );
  });

  test('it should answer 415 for a content type it cannot read', async () => {
    // Arrange
    const { server, punchoutService } = await app();

    // Act
    const response = await server.inject({
      method: 'POST',
      url: '/punchout-gateway/sessions',
      headers: { ...auth, 'content-type': 'application/xml' },
      payload: '<session />',
    });

    // Assert
    expect(response.statusCode).toBe(415);
    expect(punchoutService.createPunchoutSession).not.toHaveBeenCalled();
  });

  test("it should answer a refused session in the commercetools error format, with the merchant's error page", async () => {
    // Arrange
    const { server, punchoutService } = await app();
    vi.mocked(punchoutService.createPunchoutSession).mockRejectedValue(new ErrorNotFound('customer', 'jane.doe'));

    // Act
    const response = await server.inject({
      method: 'POST',
      url: '/punchout-gateway/sessions',
      headers: auth,
      payload: aSessionRequest(),
    });

    // Assert
    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      statusCode: 400,
      message: 'The buyer is not a customer of the merchant',
      errors: [
        {
          code: 'CreatePunchoutSession',
          message: 'The buyer is not a customer of the merchant',
          errorUrl: 'https://shop.test/punchout/error?error=unknown_buyer',
        },
      ],
    });
  });

  test('it should refuse a request without the gateway API key', async () => {
    // Arrange
    const { server } = await app();

    // Act
    const response = await server.inject({
      method: 'POST',
      url: '/punchout-gateway/sessions',
      payload: aSessionRequest(),
    });

    // Assert
    expect(response.statusCode).toBe(401);
  });

  test('it should refuse a request without a session id', async () => {
    // Arrange
    const { server, punchoutService } = await app();
    const { sessionId: _omitted, ...request } = aSessionRequest();

    // Act
    const response = await server.inject({
      method: 'POST',
      url: '/punchout-gateway/sessions',
      headers: auth,
      payload: request,
    });

    // Assert
    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ statusCode: 400, errors: [{ code: 'InvalidInput' }] });
    expect(punchoutService.createPunchoutSession).not.toHaveBeenCalled();
  });

  test('it should refuse a field longer than its limit', async () => {
    // Arrange
    const { server } = await app();

    // Act
    const response = await server.inject({
      method: 'POST',
      url: '/punchout-gateway/sessions',
      headers: auth,
      payload: { ...aSessionRequest(), sessionId: 'x'.repeat(256) },
    });

    // Assert
    expect(response.statusCode).toBe(400);
  });
});

describe('POST /punchout-gateway/purchase-orders', () => {
  test('it should hand the mapped order to the service and answer the order id', async () => {
    // Arrange
    const { server, punchoutService } = await app();

    // Act
    const response = await server.inject({
      method: 'POST',
      url: '/punchout-gateway/purchase-orders',
      headers: auth,
      payload: aPurchaseOrder(),
    });

    // Assert
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ orderId: 'order-1' });
    expect(punchoutService.createPurchaseOrder).toHaveBeenCalledWith(expect.objectContaining({ poNumber: 'PO-123' }));
  });

  test('it should answer a refused order in the commercetools error format', async () => {
    // Arrange
    const { server, punchoutService } = await app();
    vi.mocked(punchoutService.createPurchaseOrder).mockRejectedValue(
      new ErrorInvalidInput('SKU 45L017 is discontinued'),
    );

    // Act
    const response = await server.inject({
      method: 'POST',
      url: '/punchout-gateway/purchase-orders',
      headers: auth,
      payload: aPurchaseOrder(),
    });

    // Assert
    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      statusCode: 400,
      message: 'SKU 45L017 is discontinued',
      errors: [{ code: 'InvalidInput', message: 'SKU 45L017 is discontinued' }],
    });
  });

  test("it should answer a commercetools error with commercetools' status and a message of the connector", async () => {
    // Arrange
    const { server, punchoutService } = await app();
    vi.mocked(punchoutService.createPurchaseOrder).mockRejectedValue(
      new CommercetoolsApiError({
        statusCode: 400,
        body: { message: 'Some line items are out of stock', errors: [{ code: 'OutOfStock' }] },
      }),
    );

    // Act
    const response = await server.inject({
      method: 'POST',
      url: '/punchout-gateway/purchase-orders',
      headers: auth,
      payload: aPurchaseOrder(),
    });

    // Assert
    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ statusCode: 400, message: 'commercetools refused the request' });
  });

  test('it should answer a 5xx with a generic message', async () => {
    // Arrange
    const { server, punchoutService } = await app();
    vi.mocked(punchoutService.createPurchaseOrder).mockRejectedValue(
      new CommercetoolsApiError({ statusCode: 500, body: { message: 'boom' } }),
    );

    // Act
    const response = await server.inject({
      method: 'POST',
      url: '/punchout-gateway/purchase-orders',
      headers: auth,
      payload: aPurchaseOrder(),
    });

    // Assert
    expect(response.statusCode).toBe(500);
    expect(response.json()).toMatchObject({ statusCode: 500, message: 'Internal server error' });
  });

  test('it should refuse an order without lines', async () => {
    // Arrange
    const { server } = await app();

    // Act
    const response = await server.inject({
      method: 'POST',
      url: '/punchout-gateway/purchase-orders',
      headers: auth,
      payload: { ...aPurchaseOrder(), lineItems: [] },
    });

    // Assert
    expect(response.statusCode).toBe(400);
  });

  test('it should refuse an order with more lines than the limit', async () => {
    // Arrange
    const { server } = await app();
    const order = aPurchaseOrder();
    const line = order.lineItems[0];

    // Act
    const response = await server.inject({
      method: 'POST',
      url: '/punchout-gateway/purchase-orders',
      headers: auth,
      payload: { ...order, lineItems: Array.from({ length: 1001 }, () => line) },
    });

    // Assert
    expect(response.statusCode).toBe(400);
  });

  test('it should refuse an amount that is not in cents', async () => {
    // Arrange
    const { server } = await app();

    // Act
    const response = await server.inject({
      method: 'POST',
      url: '/punchout-gateway/purchase-orders',
      headers: auth,
      payload: { ...aPurchaseOrder(), totalPrice: { centAmount: 142.09, currencyCode: 'USD' } },
    });

    // Assert
    expect(response.statusCode).toBe(400);
  });
});
