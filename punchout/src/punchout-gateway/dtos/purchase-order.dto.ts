import { LongText, MAX_LINES, Text } from '@core/dtos/common.dto.js';
import { PunchoutGatewayAddress, PunchoutGatewayMoney } from '@punchout-gateway/dtos/common.dto.js';
import Type, { type Static } from 'typebox';

/**
 * One line of the gateway's purchase order. `lineItemId` is the one the connector gave the line in the return cart,
 * absent on a line the buyer's company added.
 */
export const PunchoutGatewayPurchaseOrderLineItemDraft = Type.Object({
  lineNumber: Text({ minLength: 1 }),
  sku: Text({ minLength: 1 }),
  quantity: Type.Number(),
  lineItemId: Type.Optional(Text()),
  price: Type.Optional(PunchoutGatewayMoney),
  description: Type.Optional(LongText()),
  unitOfMeasure: Type.Optional(Text()),
  comments: Type.Optional(LongText()),
  requestedDeliveryDate: Type.Optional(Text()),
  additionalData: Type.Optional(Type.Record(Type.String(), Type.Unknown())),
});
export type PunchoutGatewayPurchaseOrderLineItemDraft = Static<typeof PunchoutGatewayPurchaseOrderLineItemDraft>;

/**
 * The gateway's approved purchase order. `id` is the gateway's id of this delivery, the same on every retry, and
 * `merchantId` is the one the connector gave the return cart.
 */
export const PunchoutGatewayPurchaseOrderDraft = Type.Object({
  id: Text({ minLength: 1 }),
  poNumber: Text({ minLength: 1 }),
  type: Type.Union([Type.Literal('new'), Type.Literal('update'), Type.Literal('delete')]),
  merchantId: Type.Optional(Text()),
  sessionId: Type.Optional(Text()),
  totalPrice: PunchoutGatewayMoney,
  shippingPrice: Type.Optional(PunchoutGatewayMoney),
  taxPrice: Type.Optional(PunchoutGatewayMoney),
  shippingAddress: Type.Optional(PunchoutGatewayAddress),
  billingAddress: Type.Optional(PunchoutGatewayAddress),
  lineItems: Type.Array(PunchoutGatewayPurchaseOrderLineItemDraft, { minItems: 1, maxItems: MAX_LINES }),
});
export type PunchoutGatewayPurchaseOrderDraft = Static<typeof PunchoutGatewayPurchaseOrderDraft>;

/**
 * What the gateway gets back when the purchase order became an order: the merchant's order id.
 */
export type PunchoutGatewayPurchaseOrderDto = {
  orderId: string;
};
