import type { PurchaseOrder, PurchaseOrderLine } from '@core/services/types/punchout.type.js';
import { convertAddress } from '@punchout-gateway/converters/punchout-session.converter.js';
import type {
  PunchoutGatewayPurchaseOrderDraft,
  PunchoutGatewayPurchaseOrderLineItemDraft,
} from '@punchout-gateway/dtos/purchase-order.dto.js';
import { convertOrderCustomFields } from '@punchout-gateway/order-custom-fields.js';

/**
 * Converts the gateway's purchase order into the one core understands. The cart it comes from is its `merchantId`, and
 * the cart line of each line is its `lineItemId`. The connector sent those ids in the return cart.
 *
 * @param draft a validated purchase order.
 */
export const convertPurchaseOrder = (draft: PunchoutGatewayPurchaseOrderDraft): PurchaseOrder => ({
  externalId: draft.id,
  poNumber: draft.poNumber,
  type: draft.type,
  cartId: draft.merchantId,
  externalSessionId: draft.sessionId,
  customFields: convertOrderCustomFields(draft.id, draft.sessionId),
  amount: draft.totalPrice,
  shipping: draft.shippingPrice,
  tax: draft.taxPrice,
  shippingAddress: convertAddress(draft.shippingAddress),
  billingAddress: convertAddress(draft.billingAddress),
  lineItems: draft.lineItems.map(convertPurchaseOrderLine),
});

/**
 * Converts one line of a purchase order. The cart line it comes from is its `lineItemId`, if any.
 */
const convertPurchaseOrderLine = (lineItem: PunchoutGatewayPurchaseOrderLineItemDraft): PurchaseOrderLine => ({
  lineItemId: lineItem.lineItemId,
  externalLineNumber: lineItem.lineNumber,
  sku: lineItem.sku,
  quantity: lineItem.quantity,
  unitPrice: lineItem.price,
  requestedDeliveryDate: lineItem.requestedDeliveryDate,
  comments: lineItem.comments,
  additionalData: lineItem.additionalData,
});
