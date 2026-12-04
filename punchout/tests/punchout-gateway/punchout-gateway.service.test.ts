import { ErrorGeneral, ErrorInvalidInput, ErrorInvalidOperation, ErrorNotFound } from '@core/libs/errors/app.error.js';
import type { PunchoutCart } from '@core/services/types/punchout.type.js';
import { PunchoutGatewayClient } from '@punchout-gateway/clients/punchout-gateway.client.js';
import { ErrorCreatePunchoutSession } from '@punchout-gateway/errors/create-punchout-session.error.js';
import { PunchoutGatewayRefusalError } from '@punchout-gateway/errors/punchout-gateway-refusal.error.js';
import { PunchoutGatewayService } from '@punchout-gateway/punchout-gateway.service.js';
import { aPurchaseOrder, aSessionRequest } from '@tests/helpers/punchout-gateway.fixtures.js';
import { aPunchoutService } from '@tests/helpers/server.helper.js';

const REDIRECT_URL = 'https://api.punchout-gateway.test/sessions/ABCD1234efg567/return';

const session = {
  id: 'ses-1',
  operation: 'create' as const,
  customer: { id: 'cus-1', organization: { name: 'Acme' } },
  externalSessionId: 'ABCD1234efg567',
  expiresAt: '2026-10-28T11:00:00.000Z',
};

const cart: PunchoutCart = {
  cartId: 'cart-1',
  currency: 'USD',
  total: 21,
  lines: [
    {
      id: 'li-1',
      sku: 'SKU-1',
      quantity: 2,
      unitPrice: 10.5,
      description: 'Crane hook',
      language: 'en-US',
      unitOfMeasure: 'EA',
      classification: '24101600',
    },
  ],
};

const service = () => {
  const client = new PunchoutGatewayClient({
    apiUrl: 'https://api.punchout-gateway.test',
    apiKey: 'gateway-outbound-api-key',
    timeoutMs: 1_000,
  });
  vi.spyOn(client, 'sendReturnCart').mockResolvedValue({ redirectUrl: REDIRECT_URL });

  const punchoutService = aPunchoutService();
  vi.spyOn(punchoutService, 'createPunchoutSession').mockResolvedValue({
    startUrl: 'https://shop.test/punchout/start?session=ses-1',
  });
  vi.spyOn(punchoutService, 'createPurchaseOrder').mockResolvedValue({ orderId: 'order-1' });

  const punchoutGatewayService = new PunchoutGatewayService({
    punchoutGatewayClient: client,
    merchantErrorUrl: 'https://shop.test/punchout/error',
    punchoutService: () => punchoutService,
  });

  return { client, punchoutService, service: punchoutGatewayService };
};

describe('PunchoutGatewayService.createPunchoutSession', () => {
  test('it should open the session from the converted request and answer the start url', async () => {
    // Arrange
    const { punchoutService, service: gateway } = service();

    // Act
    const response = await gateway.createPunchoutSession(aSessionRequest());

    // Assert
    expect(response).toEqual({ startUrl: 'https://shop.test/punchout/start?session=ses-1' });
    expect(punchoutService.createPunchoutSession).toHaveBeenCalledWith(
      expect.objectContaining({ externalSessionId: 'ABCD1234efg567', operation: 'create' }),
    );
  });

  test.each([
    ['a buyer no customer matches', new ErrorNotFound('customer', 'contact.name'), 'unknown_buyer'],
    ['a buyer the merchant refuses', new ErrorInvalidOperation('The customer has no email'), 'buyer_refused'],
    ['a buyer without an id and an email', new ErrorInvalidInput('The buyer has no id'), 'missing_buyer_identity'],
    ['any other error', new Error('boom'), 'unknown_error'],
  ])('it should refuse %s with the merchant error page', async (_case, error, errorType) => {
    // Arrange
    const { punchoutService, service: gateway } = service();
    vi.mocked(punchoutService.createPunchoutSession).mockRejectedValue(error);

    // Act
    const act = gateway.createPunchoutSession(aSessionRequest());

    // Assert
    await expect(act).rejects.toMatchObject({
      constructor: ErrorCreatePunchoutSession,
      errorUrl: `https://shop.test/punchout/error?error=${errorType}`,
    });
  });

  test('it should keep the message of a refusal of the merchant', async () => {
    // Arrange
    const { punchoutService, service: gateway } = service();
    vi.mocked(punchoutService.createPunchoutSession).mockRejectedValue(
      new ErrorInvalidOperation('The customer has no email'),
    );

    // Act
    const act = gateway.createPunchoutSession(aSessionRequest());

    // Assert
    await expect(act).rejects.toMatchObject({ message: 'The customer has no email' });
  });

  test.each([
    ['an unexpected error', new SyntaxError('Unexpected token < in JSON at position 0')],
    ['a commercetools error', new ErrorGeneral('boom')],
  ])('it should answer a fixed message for %s and keep the error as the cause', async (_case, error) => {
    // Arrange
    const { punchoutService, service: gateway } = service();
    vi.mocked(punchoutService.createPunchoutSession).mockRejectedValue(error);

    // Act
    const act = gateway.createPunchoutSession(aSessionRequest());

    // Assert
    await expect(act).rejects.toMatchObject({ message: 'The punchout session could not be created', cause: error });
  });
});

describe('PunchoutGatewayService.createPurchaseOrder', () => {
  test("it should hand the converted order to core and answer the merchant's order id", async () => {
    // Arrange
    const { punchoutService, service: gateway } = service();

    // Act
    const response = await gateway.createPurchaseOrder(aPurchaseOrder());

    // Assert
    expect(response).toEqual({ orderId: 'order-1' });
    expect(punchoutService.createPurchaseOrder).toHaveBeenCalledWith(expect.objectContaining({ poNumber: 'PO-123' }));
  });
});

describe('PunchoutGatewayService.sendCart', () => {
  test("it should post the converted return cart to the return cart path of the session's external id", async () => {
    // Arrange
    const { client, service: gateway } = service();

    // Act
    await gateway.sendCart(session, cart);

    // Assert
    expect(client.sendReturnCart).toHaveBeenCalledWith('ABCD1234efg567', {
      merchantId: 'cart-1',
      totalPrice: { centAmount: 2100, currencyCode: 'USD' },
      lineItems: [
        {
          lineItemId: 'li-1',
          sku: 'SKU-1',
          quantity: 2,
          price: { centAmount: 1050, currencyCode: 'USD' },
          description: 'Crane hook',
          language: 'en-US',
          unitOfMeasure: 'EA',
          classification: '24101600',
        },
      ],
    });
  });

  test('it should answer the redirect url the gateway replies with', async () => {
    // Arrange
    const { service: gateway } = service();

    // Act
    const answer = await gateway.sendCart(session, cart);

    // Assert
    expect(answer).toEqual({ redirectUrl: REDIRECT_URL });
  });

  test('it should let the refusal of the gateway through as it is', async () => {
    // Arrange
    const { client, service: gateway } = service();
    const refusal = new PunchoutGatewayRefusalError(400, { message: 'Request is not valid' });
    vi.spyOn(client, 'sendReturnCart').mockRejectedValue(refusal);

    // Act
    const act = gateway.sendCart(session, cart);

    // Assert
    await expect(act).rejects.toBe(refusal);
  });

  test('it should let the failure of the gateway through as a general error', async () => {
    // Arrange
    const { client, service: gateway } = service();
    vi.spyOn(client, 'sendReturnCart').mockRejectedValue(new ErrorGeneral('There was a problem with the gateway'));

    // Act
    const act = gateway.sendCart(session, cart);

    // Assert
    await expect(act).rejects.toBeInstanceOf(ErrorGeneral);
  });
});
