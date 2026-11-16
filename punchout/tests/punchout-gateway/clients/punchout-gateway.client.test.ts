import { ErrorBadGateway, ErrorGeneral } from '@core/libs/errors/app.error.js';
import { PunchoutGatewayClient } from '@punchout-gateway/clients/punchout-gateway.client.js';
import type { PunchoutGatewayReturnCart } from '@punchout-gateway/clients/types/return-cart.type.js';
import { PunchoutGatewayRefusalError } from '@punchout-gateway/errors/punchout-gateway-refusal.error.js';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';

const API_URL = 'https://api.punchout-gateway.test';
const EXTERNAL_SESSION_ID = 'ABCD1234efg567';
const RETURN_CART_URL = `${API_URL}/sessions/${EXTERNAL_SESSION_ID}/return-cart`;
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const client = (retry?: ConstructorParameters<typeof PunchoutGatewayClient>[0]['retry']) =>
  new PunchoutGatewayClient({ apiUrl: `${API_URL}/`, apiKey: 'gateway-outbound-api-key', timeoutMs: 1_000, retry });

const returnCart: PunchoutGatewayReturnCart = {
  merchantId: 'a1b2c3d4-e5f6-4711-8899-aabbccddeeff',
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
};

describe('PunchoutGatewayClient.sendReturnCart', () => {
  test('it should post the return cart as JSON with the API key to the return cart path of the external session id and answer what the gateway replies', async () => {
    // Arrange
    const requests: Request[] = [];
    server.use(
      http.post(RETURN_CART_URL, async ({ request }) => {
        requests.push(request.clone());

        return HttpResponse.json({ redirectUrl: `${API_URL}/return` });
      }),
    );

    // Act
    const answer = await client().sendReturnCart(EXTERNAL_SESSION_ID, returnCart);

    // Assert
    expect(answer).toEqual({ redirectUrl: `${API_URL}/return` });
    expect(requests[0]?.headers.get('content-type')).toBe('application/json');
    expect(requests[0]?.headers.get('x-api-key')).toBe('gateway-outbound-api-key');
    expect(await requests[0]?.json()).toEqual(returnCart);
  });

  test('it should fail as a general error when the gateway fails', async () => {
    // Arrange
    server.use(http.post(RETURN_CART_URL, () => HttpResponse.json({ message: 'boom' }, { status: 500 })));

    // Act
    const act = client().sendReturnCart(EXTERNAL_SESSION_ID, returnCart);

    // Assert
    await expect(act).rejects.toBeInstanceOf(ErrorGeneral);
  });

  test('it should send the return cart again when the gateway answers 503', async () => {
    // Arrange
    let calls = 0;
    server.use(
      http.post(RETURN_CART_URL, () => {
        calls++;

        return calls < 3
          ? new HttpResponse(null, { status: 503 })
          : HttpResponse.json({ redirectUrl: `${API_URL}/return` });
      }),
    );

    // Act
    const answer = await client({ sleep: async () => undefined }).sendReturnCart(EXTERNAL_SESSION_ID, returnCart);

    // Assert
    expect(answer).toEqual({ redirectUrl: `${API_URL}/return` });
    expect(calls).toBe(3);
  });

  test('it should fail as a general error when the gateway keeps answering 503', async () => {
    // Arrange
    server.use(http.post(RETURN_CART_URL, () => new HttpResponse(null, { status: 503 })));

    // Act
    const act = client({ maxRetries: 2, sleep: async () => undefined }).sendReturnCart(EXTERNAL_SESSION_ID, returnCart);

    // Assert
    await expect(act).rejects.toBeInstanceOf(ErrorGeneral);
  });

  test('it should fail as a refusal with the status and the body when the gateway answers a 4xx', async () => {
    // Arrange
    server.use(
      http.post(RETURN_CART_URL, () => HttpResponse.json({ message: 'Request is not valid' }, { status: 400 })),
    );

    // Act
    const act = client().sendReturnCart(EXTERNAL_SESSION_ID, returnCart);

    // Assert
    await expect(act).rejects.toMatchObject({
      status: 400,
      body: { message: 'Request is not valid' },
    });
    await expect(act).rejects.toBeInstanceOf(PunchoutGatewayRefusalError);
  });

  test('it should keep a 4xx body that is not JSON as text', async () => {
    // Arrange
    server.use(http.post(RETURN_CART_URL, () => new HttpResponse('nope', { status: 422 })));

    // Act
    const act = client().sendReturnCart(EXTERNAL_SESSION_ID, returnCart);

    // Assert
    await expect(act).rejects.toMatchObject({ status: 422, body: 'nope' });
  });

  test('it should fail as a bad gateway when the gateway cannot be reached', async () => {
    // Arrange
    server.use(http.post(RETURN_CART_URL, () => HttpResponse.error()));

    // Act
    const act = client().sendReturnCart(EXTERNAL_SESSION_ID, returnCart);

    // Assert
    await expect(act).rejects.toBeInstanceOf(ErrorBadGateway);
  });
});
