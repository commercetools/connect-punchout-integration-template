import { ErrorInvalidInput } from '@core/libs/errors/app.error.js';
import type { PunchoutCart } from '@core/services/types/punchout.type.js';
import { convertReturnCart } from '@punchout-gateway/converters/return-cart.converter.js';

const aTransfer = (overrides: Partial<PunchoutCart> = {}): PunchoutCart => ({
  cartId: 'cart-12',
  currency: 'USD',
  total: 10,
  lines: [
    {
      id: 'li-1',
      sku: 'SKU-1',
      quantity: 1,
      unitPrice: 10,
      description: 'Washer',
      language: 'en-US',
      unitOfMeasure: 'EA',
    },
  ],
  ...overrides,
});

describe('convertReturnCart', () => {
  test('it should map the cart and every line in cents, with the cart id as the merchant id and the cart line id on each line', () => {
    // Arrange
    const transfer: PunchoutCart = {
      cartId: 'cart-12',
      currency: 'USD',
      total: 142.09,
      shipping: { price: 10 },
      tax: { price: 8.64 },
      lines: [
        {
          id: 'li-1',
          sku: '45L017',
          quantity: 3,
          unitPrice: 41.15,
          description: 'Low Arc Kitchen Faucet',
          language: 'en-US',
          unitOfMeasure: 'EA',
          classification: '56101720',
          classificationScheme: 'UNSPSC',
          manufacturerName: 'Kissler & Co. Inc.',
          manufacturerPartNumber: '77-1206',
          leadTimeDays: 3,
          imageUrl: 'https://shop.test/images/77-1206.jpg',
        },
      ],
    };

    // Act
    const returnCart = convertReturnCart(transfer);

    // Assert
    expect(returnCart).toEqual({
      merchantId: 'cart-12',
      totalPrice: { centAmount: 14209, currencyCode: 'USD' },
      shippingPrice: { centAmount: 1000, currencyCode: 'USD' },
      taxPrice: { centAmount: 864, currencyCode: 'USD' },
      lineItems: [
        {
          lineItemId: 'li-1',
          sku: '45L017',
          quantity: 3,
          price: { centAmount: 4115, currencyCode: 'USD' },
          description: 'Low Arc Kitchen Faucet',
          language: 'en-US',
          unitOfMeasure: 'EA',
          classification: '56101720',
          classificationScheme: 'UNSPSC',
          manufacturerName: 'Kissler & Co. Inc.',
          manufacturerPartNumber: '77-1206',
          leadTimeDays: 3,
          imageUrl: 'https://shop.test/images/77-1206.jpg',
        },
      ],
    });
  });

  test('it should leave out what the cart does not carry', () => {
    // Act
    const returnCart = convertReturnCart(aTransfer());

    // Assert
    expect(JSON.parse(JSON.stringify(returnCart))).toEqual({
      merchantId: 'cart-12',
      totalPrice: { centAmount: 1000, currencyCode: 'USD' },
      lineItems: [
        {
          lineItemId: 'li-1',
          sku: 'SKU-1',
          quantity: 1,
          price: { centAmount: 1000, currencyCode: 'USD' },
          description: 'Washer',
          language: 'en-US',
          unitOfMeasure: 'EA',
        },
      ],
    });
  });

  test("it should convert amounts to cents in the currency's own fraction digits", () => {
    // Arrange
    const transfer = aTransfer({ currency: 'JPY', total: 1400 });

    // Act
    const returnCart = convertReturnCart(transfer);

    // Assert
    expect(returnCart.totalPrice).toEqual({ centAmount: 1400, currencyCode: 'JPY' });
    expect(returnCart.lineItems[0]?.price).toEqual({ centAmount: 10, currencyCode: 'JPY' });
  });

  test('it should refuse a currency that is not a currency code', () => {
    // Act
    const act = () => convertReturnCart(aTransfer({ currency: 'NOPE' }));

    // Assert
    expect(act).toThrow(ErrorInvalidInput);
  });
});
