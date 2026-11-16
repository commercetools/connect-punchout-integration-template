import type { PunchoutGatewaySessionDraft } from '@punchout-gateway/dtos/punchout-session.dto.js';
import type { PunchoutGatewayPurchaseOrderDraft } from '@punchout-gateway/dtos/purchase-order.dto.js';

/**
 * A session request as the punchout gateway sends it, with every field.
 */
export const aSessionRequest = (): PunchoutGatewaySessionDraft => ({
  sessionId: 'ABCD1234efg567',
  operation: 'create',
  buyer: {
    externalId: 'contact.name',
    email: 'contact@buyer.com',
    name: 'Contact Name',
    organization: { id: '123', name: 'Buyer Corp.' },
  },
  shippingAddress: {
    key: 'Main',
    name: 'Main Office',
    streetName: '3445 Seminole Trail #218',
    city: 'Charlottesville',
    state: 'VA',
    postalCode: '22911',
    country: 'US',
  },
  redirectUrl: 'https://api.punchout-gateway.test/sessions/ABCD1234efg567/return',
  buyerCookie: 'SESSION-123456',
  lineItems: [],
});

/**
 * A purchase order as the punchout gateway sends it, with every field.
 */
export const aPurchaseOrder = (): PunchoutGatewayPurchaseOrderDraft => ({
  id: '12345678',
  poNumber: 'PO-123',
  type: 'new',
  merchantId: 'a1b2c3d4-e5f6-4711-8899-aabbccddeeff',
  sessionId: 'abcde12345fghij',
  totalPrice: { centAmount: 14209, currencyCode: 'USD' },
  shippingPrice: { centAmount: 1009, currencyCode: 'USD' },
  taxPrice: { centAmount: 864, currencyCode: 'USD' },
  shippingAddress: {
    key: 'TN.04',
    name: 'Test Corp. - Nashville Branch',
    streetName: '123 Test St.; Suite A',
    city: 'Nashville',
    state: 'TN',
    postalCode: '37011',
    country: 'US',
  },
  billingAddress: {
    key: 'TN.04',
    name: 'Test Corp. - Nashville Branch',
    streetName: '123 Test St.; Suite A',
    city: 'Nashville',
    state: 'TN',
    postalCode: '37011',
    country: 'US',
  },
  lineItems: [
    {
      lineNumber: '101',
      sku: '45L017',
      quantity: 3,
      lineItemId: 'li-1',
      price: { centAmount: 4115, currencyCode: 'USD' },
      description: 'Low Arc Kitchen Faucet',
      unitOfMeasure: 'EA',
      comments: 'Please ship complete',
      requestedDeliveryDate: '2022-12-25',
    },
  ],
});
