import { convertPurchaseOrder } from '@punchout-gateway/converters/purchase-order.converter.js';
import { aPurchaseOrder } from '@tests/helpers/punchout-gateway.fixtures.js';

describe('convertPurchaseOrder', () => {
  test('it should map the purchase order', () => {
    // Arrange
    const request = aPurchaseOrder();

    // Act
    const order = convertPurchaseOrder(request);

    // Assert
    expect(order).toEqual({
      externalId: '12345678',
      poNumber: 'PO-123',
      type: 'new',
      cartId: 'a1b2c3d4-e5f6-4711-8899-aabbccddeeff',
      externalSessionId: 'abcde12345fghij',
      customFields: { gatewayOrderId: '12345678', gatewaySessionId: 'abcde12345fghij' },
      amount: { centAmount: 14209, currencyCode: 'USD' },
      shipping: { centAmount: 1009, currencyCode: 'USD' },
      tax: { centAmount: 864, currencyCode: 'USD' },
      shippingAddress: {
        id: 'TN.04',
        name: 'Test Corp. - Nashville Branch',
        streets: '123 Test St.; Suite A',
        city: 'Nashville',
        state: 'TN',
        postalCode: '37011',
        country: 'US',
        countryCode: 'US',
      },
      billingAddress: {
        id: 'TN.04',
        name: 'Test Corp. - Nashville Branch',
        streets: '123 Test St.; Suite A',
        city: 'Nashville',
        state: 'TN',
        postalCode: '37011',
        country: 'US',
        countryCode: 'US',
      },
      lineItems: [
        {
          externalLineNumber: '101',
          quantity: 3,
          lineItemId: 'li-1',
          unitPrice: { centAmount: 4115, currencyCode: 'USD' },
          requestedDeliveryDate: '2022-12-25',
          comments: 'Please ship complete',
          sku: '45L017',
        },
      ],
    });
  });

  test('it should keep only the order id as a custom field when the purchase order has no session id', () => {
    // Arrange
    const request = aPurchaseOrder();
    delete request.sessionId;

    // Act
    const order = convertPurchaseOrder(request);

    // Assert
    expect(order.externalSessionId).toBeUndefined();
    expect(order.customFields).toEqual({ gatewayOrderId: '12345678' });
  });

  test('it should keep the additional data of a line', () => {
    // Arrange
    const request = aPurchaseOrder();
    const [lineItem] = request.lineItems;
    request.lineItems = [
      { ...lineItem, additionalData: { costCenter: 'CC-7', gift: true } },
    ] as typeof request.lineItems;

    // Act
    const order = convertPurchaseOrder(request);

    // Assert
    expect(order.lineItems[0]?.additionalData).toEqual({ costCenter: 'CC-7', gift: true });
  });

  test('it should take the cart from the merchant id and the cart line of each line from its line item id', () => {
    // Arrange
    const request = aPurchaseOrder();
    const [lineItem] = request.lineItems;
    request.lineItems = [
      { ...lineItem, lineNumber: '101', lineItemId: 'li-2' },
      { ...lineItem, lineNumber: '102', lineItemId: 'li-1' },
      { ...lineItem, lineNumber: '103', lineItemId: undefined },
    ] as typeof request.lineItems;

    // Act
    const order = convertPurchaseOrder(request);

    // Assert
    expect(order.cartId).toBe('a1b2c3d4-e5f6-4711-8899-aabbccddeeff');
    expect(order.lineItems.map((line) => line.lineItemId)).toEqual(['li-2', 'li-1', undefined]);
  });

  test('it should leave the cart out when the purchase order has no merchant id', () => {
    // Arrange
    const request = aPurchaseOrder();
    delete request.merchantId;

    // Act
    const order = convertPurchaseOrder(request);

    // Assert
    expect(order.cartId).toBeUndefined();
  });

  test('it should leave shipping and tax out when the gateway sends none', () => {
    // Arrange
    const request = aPurchaseOrder();
    delete request.shippingPrice;
    delete request.taxPrice;

    // Act
    const order = convertPurchaseOrder(request);

    // Assert
    expect(order.shipping).toBeUndefined();
    expect(order.tax).toBeUndefined();
  });
});
