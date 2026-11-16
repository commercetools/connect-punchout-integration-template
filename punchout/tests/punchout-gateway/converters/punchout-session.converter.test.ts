import { convertPunchoutSessionDraft } from '@punchout-gateway/converters/punchout-session.converter.js';
import { aSessionRequest } from '@tests/helpers/punchout-gateway.fixtures.js';

describe('convertPunchoutSessionDraft', () => {
  test('it should map the session request to the PunchOut setup', () => {
    // Arrange
    const request = aSessionRequest();

    // Act
    const setup = convertPunchoutSessionDraft(request);

    // Assert
    expect(setup).toEqual({
      operation: 'create',
      customer: {
        email: 'contact@buyer.com',
        name: 'Contact Name',
        externalId: 'contact.name',
        organization: { id: '123', name: 'Buyer Corp.' },
      },
      shippingAddress: {
        id: 'Main',
        name: 'Main Office',
        streets: '3445 Seminole Trail #218',
        city: 'Charlottesville',
        state: 'VA',
        postalCode: '22911',
        country: 'US',
        countryCode: 'US',
      },
      externalSessionId: 'ABCD1234efg567',
      additionalData: {
        redirectUrl: 'https://api.punchout-gateway.test/sessions/ABCD1234efg567/return',
        buyerCookie: 'SESSION-123456',
        lineItems: [],
      },
    });
  });

  test('it should take the operation of the request', () => {
    // Arrange
    const request = aSessionRequest();
    request.operation = 'inspect';

    // Act
    const setup = convertPunchoutSessionDraft(request);

    // Assert
    expect(setup.operation).toBe('inspect');
  });

  test('it should create the session when the gateway leaves the operation out', () => {
    // Arrange
    const request = aSessionRequest();
    delete request.operation;

    // Act
    const setup = convertPunchoutSessionDraft(request);

    // Assert
    expect(setup.operation).toBe('create');
  });

  test('it should leave out what the buyer system did not send', () => {
    // Arrange
    const request = aSessionRequest();
    request.buyer = { organization: { name: 'Buyer Corp.' } };
    delete request.shippingAddress;

    // Act
    const setup = convertPunchoutSessionDraft(request);

    // Assert
    expect(setup.customer).toEqual({ organization: { name: 'Buyer Corp.' } });
    expect(setup.shippingAddress).toBeUndefined();
  });

  test('it should leave the customer empty when the gateway sends no buyer', () => {
    // Arrange
    const request = aSessionRequest();
    delete request.buyer;

    // Act
    const setup = convertPunchoutSessionDraft(request);

    // Assert
    expect(setup.customer).toEqual({});
  });
});
